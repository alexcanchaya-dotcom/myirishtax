import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import Stripe from 'stripe';
import { authOptions } from '@/lib/auth/authOptions';
import { siteBaseUrl, stripeSecretKey } from '@/lib/billing/plans';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const key = stripeSecretKey(process.env);
    const base = siteBaseUrl(process.env);
    if (!key || !base) {
      return NextResponse.json({ error: 'Billing is not available yet' }, { status: 503 });
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Please sign in first' }, { status: 401 });
    }
    if (!session.user.stripeCustomerId) {
      return NextResponse.json({ error: 'No subscription found' }, { status: 404 });
    }

    const stripe = new Stripe(key, { apiVersion: '2024-06-20' as any });
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: session.user.stripeCustomerId,
      return_url: base + '/dashboard/subscription',
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    console.error('Portal session error:', error);
    return NextResponse.json({ error: 'Failed to create portal session' }, { status: 500 });
  }
}
