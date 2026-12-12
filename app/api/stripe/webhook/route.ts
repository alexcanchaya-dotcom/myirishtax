import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';
import { siteStatusFor, stripeSecretKey, tierForPriceId, webhookSecret } from '@/lib/billing/plans';

export const dynamic = 'force-dynamic';

const prisma = new PrismaClient();

const toDate = (seconds: unknown) => (typeof seconds === 'number' ? new Date(seconds * 1000) : undefined);
const id = (v: unknown): string | null =>
  typeof v === 'string' ? v : v && typeof (v as { id?: unknown }).id === 'string' ? (v as { id: string }).id : null;

/**
 * Stripe webhook. Fails closed: with no real signing secret or key the route refuses every request,
 * so nobody can forge an event with a well-known fallback secret and upgrade an account.
 * Only prices this site sells (see lib/billing/plans.ts) change a user's tier.
 */
export async function POST(request: Request) {
  const secret = webhookSecret(process.env);
  const key = stripeSecretKey(process.env);
  if (!secret || !key) {
    return NextResponse.json({ error: 'Webhook is not configured' }, { status: 503 });
  }
  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  const stripe = new Stripe(key, { apiVersion: '2024-06-20' as any });
  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const subscriptionId = id(session.subscription);
        if (session.mode !== 'subscription' || !subscriptionId) break;

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const priceId = subscription.items.data[0]?.price.id;
        const tier = tierForPriceId(priceId, process.env);
        if (!tier) {
          console.error('Webhook: checkout completed for a price this site does not sell:', priceId);
          return NextResponse.json({ received: true, ignored: 'unknown price' });
        }

        const where = session.client_reference_id
          ? { id: session.client_reference_id }
          : session.customer_email
            ? { email: session.customer_email }
            : null;
        if (!where) {
          console.error('Webhook: checkout completed with no user reference:', session.id);
          return NextResponse.json({ error: 'No user reference' }, { status: 400 });
        }

        await prisma.user.update({
          where,
          data: {
            stripeCustomerId: id(session.customer),
            stripeSubscriptionId: subscription.id,
            stripePriceId: priceId,
            subscriptionTier: tier,
            subscriptionStatus: siteStatusFor(subscription.status),
            subscriptionStart: toDate((subscription as any).current_period_start),
            subscriptionEnd: toDate((subscription as any).current_period_end),
          },
        });
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = id(subscription.customer);
        const priceId = subscription.items.data[0]?.price.id;
        const tier = tierForPriceId(priceId, process.env);
        if (!customerId || !tier) {
          console.error('Webhook: subscription update for a price this site does not sell:', priceId);
          return NextResponse.json({ received: true, ignored: 'unknown price' });
        }
        const status = siteStatusFor(subscription.status);

        await prisma.user.update({
          where: { stripeCustomerId: customerId },
          data: {
            stripePriceId: priceId,
            subscriptionTier: subscription.status === 'canceled' ? 'FREE' : tier,
            subscriptionStatus: status,
            subscriptionEnd: toDate((subscription as any).current_period_end),
          },
        });
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = id(subscription.customer);
        if (!customerId) break;
        await prisma.user.update({
          where: { stripeCustomerId: customerId },
          data: { subscriptionTier: 'FREE', subscriptionStatus: 'cancelled' },
        });
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = id(invoice.customer);
        if (!customerId) break;
        await prisma.user.update({
          where: { stripeCustomerId: customerId },
          data: { subscriptionStatus: 'past_due' },
        });
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    // 500 so Stripe retries (for example a subscription update that arrives before the checkout event).
    console.error('Webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
