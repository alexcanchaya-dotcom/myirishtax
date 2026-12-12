import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import {
  PLAN_TIER,
  checkoutReturnUrls,
  isCheckoutConfigured,
  priceIdFor,
  siteBaseUrl,
  stripeSecretKey,
  type Interval,
  type Plan,
} from '@/lib/billing/plans';

/**
 * Starts a Stripe Checkout session for the signed-in user.
 *
 * Card checkout stays OFF (503, exactly as before) until NEXT_PUBLIC_STRIPE_ENABLED=true and a real
 * STRIPE_SECRET_KEY and NEXTAUTH_URL are set. NextAuth and Prisma are not loaded while it is off.
 */
export const dynamic = 'force-dynamic';

const OFF = { error: 'Card payments are not available yet' };

export async function POST(request: Request) {
  const env = process.env;
  if (!isCheckoutConfigured(env)) return NextResponse.json(OFF, { status: 503 });

  const [{ getServerSession }, { authOptions }] = await Promise.all([
    import('next-auth'),
    import('@/lib/auth/authOptions'),
  ]);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Please sign in first' }, { status: 401 });
  }

  let body: { plan?: unknown; interval?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  const plan = body.plan;
  const interval = body.interval === undefined ? 'month' : body.interval;
  if (plan !== 'premium' && plan !== 'professional') {
    return NextResponse.json({ error: 'Unknown plan' }, { status: 400 });
  }
  if (interval !== 'month' && interval !== 'year') {
    return NextResponse.json({ error: 'Unknown billing interval' }, { status: 400 });
  }

  const price = priceIdFor(plan as Plan, interval as Interval, env);
  if (!price) {
    return NextResponse.json({ error: 'This plan is not available yet' }, { status: 503 });
  }

  const tier = session.user.subscriptionTier;
  if (
    session.user.subscriptionStatus === 'active' &&
    (tier === 'PROFESSIONAL' || tier === PLAN_TIER[plan as Plan])
  ) {
    return NextResponse.json({ error: 'You already have this plan or a higher one' }, { status: 409 });
  }

  try {
    const stripe = new Stripe(stripeSecretKey(env)!, { apiVersion: '2024-06-20' as any });
    const urls = checkoutReturnUrls(siteBaseUrl(env)!);
    const checkout = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price, quantity: 1 }],
      success_url: urls.success,
      cancel_url: urls.cancel,
      client_reference_id: session.user.id,
      metadata: { userId: session.user.id, plan: plan as string },
      subscription_data: { metadata: { userId: session.user.id } },
      ...(session.user.stripeCustomerId
        ? { customer: session.user.stripeCustomerId }
        : { customer_email: session.user.email }),
    });
    if (!checkout.url) throw new Error('Stripe returned no checkout URL');
    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    console.error('Checkout session error:', error);
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 502 });
  }
}
