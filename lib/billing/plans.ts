/**
 * Billing configuration: which Stripe price buys which tier, and where Stripe sends people back to.
 * All of it comes from environment variables (nothing is hardcoded and no key is ever in the code).
 *
 *   NEXT_PUBLIC_STRIPE_ENABLED=true   switch card checkout on (default off)
 *   STRIPE_SECRET_KEY                 sk_live_... or sk_test_...
 *   STRIPE_WEBHOOK_SECRET             whsec_...
 *   STRIPE_PRICE_ID_PREMIUM           monthly Premium price
 *   STRIPE_PRICE_ID_PROFESSIONAL      monthly Professional price
 *   STRIPE_PRICE_ID_PREMIUM_YEARLY    optional yearly Premium price
 *   STRIPE_PRICE_ID_PROFESSIONAL_YEARLY  optional yearly Professional price
 *   NEXTAUTH_URL                      the site's own URL, used for return links
 */
export type Plan = 'premium' | 'professional';
export type Interval = 'month' | 'year';
export type PaidTier = 'PREMIUM' | 'PROFESSIONAL';
export type Env = Record<string, string | undefined>;

export const PLAN_TIER: Record<Plan, PaidTier> = { premium: 'PREMIUM', professional: 'PROFESSIONAL' };

const PRICE_ENV: Record<Plan, Record<Interval, string>> = {
  premium: { month: 'STRIPE_PRICE_ID_PREMIUM', year: 'STRIPE_PRICE_ID_PREMIUM_YEARLY' },
  professional: { month: 'STRIPE_PRICE_ID_PROFESSIONAL', year: 'STRIPE_PRICE_ID_PROFESSIONAL_YEARLY' },
};

const real = (v: string | undefined, prefix: string): string | null => {
  const t = (v ?? '').trim();
  return t.startsWith(prefix) && !/placeholder|\.\.\./i.test(t) && t.length > prefix.length + 4 ? t : null;
};

/** The Stripe secret key, or null if it is missing or a placeholder. */
export const stripeSecretKey = (env: Env): string | null => real(env.STRIPE_SECRET_KEY, 'sk_');

/** The webhook signing secret, or null if it is missing or a placeholder. */
export const webhookSecret = (env: Env): string | null => real(env.STRIPE_WEBHOOK_SECRET, 'whsec_');

/** Price id for a plan and billing interval, or null if it is not configured. */
export function priceIdFor(plan: Plan, interval: Interval, env: Env): string | null {
  return real(env[PRICE_ENV[plan][interval]], 'price_');
}

/** Which tier a Stripe price id buys, or null for a price this site does not sell. */
export function tierForPriceId(priceId: string | undefined | null, env: Env): PaidTier | null {
  if (!priceId) return null;
  for (const plan of ['premium', 'professional'] as const) {
    for (const interval of ['month', 'year'] as const) {
      if (priceIdFor(plan, interval, env) === priceId) return PLAN_TIER[plan];
    }
  }
  return null;
}

/** The site's own base URL without a trailing slash, or null if NEXTAUTH_URL is not set. */
export function siteBaseUrl(env: Env): string | null {
  const raw = (env.NEXTAUTH_URL ?? '').trim().replace(/\/+$/, '');
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.hostname === 'localhost' ? u.origin : null;
  } catch {
    return null;
  }
}

/** Checkout is on only when the flag, a real secret key and the site URL are all set. */
export function isCheckoutConfigured(env: Env): boolean {
  return env.NEXT_PUBLIC_STRIPE_ENABLED === 'true' && stripeSecretKey(env) !== null && siteBaseUrl(env) !== null;
}

export function checkoutReturnUrls(base: string): { success: string; cancel: string } {
  return {
    success: base + '/dashboard/subscription?checkout=success',
    cancel: base + '/dashboard/subscription?checkout=cancelled',
  };
}

/** Maps a Stripe subscription status to the status the site's gates read ("active" is the only one that unlocks). */
export function siteStatusFor(stripeStatus: string): 'active' | 'past_due' | 'cancelled' | 'inactive' {
  switch (stripeStatus) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
      return 'past_due';
    case 'canceled':
      return 'cancelled';
    default:
      return 'inactive';
  }
}
