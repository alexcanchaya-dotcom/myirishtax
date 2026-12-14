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
 *   STRIPE_LIVE_MODE_APPROVED=true    required before a live key (sk_live_...) is accepted. Test keys (sk_test_...)
 *                                     need nothing extra. Without it a live key is treated as not set, so
 *                                     checkout and the webhook stay off (fail closed).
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

const rawKey = (env: Env): string | null => real(env.STRIPE_SECRET_KEY, 'sk_');

/** 'test' for sk_test_ keys, 'live' for sk_live_ keys, null if there is no usable key. */
export function stripeMode(env: Env): 'test' | 'live' | null {
  const key = rawKey(env);
  if (!key) return null;
  if (key.startsWith('sk_test_')) return 'test';
  if (key.startsWith('sk_live_')) return 'live';
  return null;
}

/**
 * The Stripe secret key, or null if it is missing, a placeholder, not a recognised test or live key, or a live key
 * that has not been approved with STRIPE_LIVE_MODE_APPROVED=true.
 */
export function stripeSecretKey(env: Env): string | null {
  const mode = stripeMode(env);
  if (mode === 'test') return rawKey(env);
  if (mode === 'live' && env.STRIPE_LIVE_MODE_APPROVED === 'true') return rawKey(env);
  return null;
}

/** The webhook signing secret, or null if it is missing or a placeholder. */
export const webhookSecret = (env: Env): string | null => real(env.STRIPE_WEBHOOK_SECRET, 'whsec_');

/** Price id for a plan and billing interval, or null if it is not configured. */
export function priceIdFor(plan: Plan, interval: Interval, env: Env): string | null {
  return real(env[PRICE_ENV[plan][interval]], 'price_');
}

/**
 * Which tier a Stripe price id buys, or null for a price this site does not sell. A price id configured for both
 * tiers is ambiguous, so it buys nothing (fail closed).
 */
export function tierForPriceId(priceId: string | undefined | null, env: Env): PaidTier | null {
  if (!priceId) return null;
  const tiers = new Set<PaidTier>();
  for (const plan of ['premium', 'professional'] as const) {
    for (const interval of ['month', 'year'] as const) {
      if (priceIdFor(plan, interval, env) === priceId) tiers.add(PLAN_TIER[plan]);
    }
  }
  return tiers.size === 1 ? [...tiers][0] : null;
}

export type StripeConfigReport = {
  mode: 'test' | 'live' | null;
  checkoutReady: boolean;
  webhookReady: boolean;
  /** Names (never values) of the environment variables still missing or unusable. */
  missing: string[];
  /** Names of price variables that hold the same price id as another plan (ambiguous). */
  duplicates: string[];
};

/** A read-only summary of the Stripe set-up, safe to log or show: it contains variable names only. */
export function stripeConfigReport(env: Env): StripeConfigReport {
  const missing: string[] = [];
  if (env.NEXT_PUBLIC_STRIPE_ENABLED !== 'true') missing.push('NEXT_PUBLIC_STRIPE_ENABLED');
  if (!rawKey(env)) missing.push('STRIPE_SECRET_KEY');
  else if (stripeMode(env) === 'live' && env.STRIPE_LIVE_MODE_APPROVED !== 'true') missing.push('STRIPE_LIVE_MODE_APPROVED');
  else if (stripeMode(env) === null) missing.push('STRIPE_SECRET_KEY (must start sk_test_ or sk_live_)');
  if (!webhookSecret(env)) missing.push('STRIPE_WEBHOOK_SECRET');
  if (!siteBaseUrl(env)) missing.push('NEXTAUTH_URL');
  if (!priceIdFor('premium', 'month', env)) missing.push('STRIPE_PRICE_ID_PREMIUM');
  if (!priceIdFor('professional', 'month', env)) missing.push('STRIPE_PRICE_ID_PROFESSIONAL');
  const seen = new Map<string, string>();
  const duplicates: string[] = [];
  for (const plan of ['premium', 'professional'] as const) {
    for (const interval of ['month', 'year'] as const) {
      const id = priceIdFor(plan, interval, env);
      if (!id) continue;
      const name = PRICE_ENV[plan][interval];
      const other = seen.get(id);
      if (other) duplicates.push(other, name);
      else seen.set(id, name);
    }
  }
  return {
    mode: stripeMode(env),
    checkoutReady: isCheckoutConfigured(env) && missing.length === 0 && duplicates.length === 0,
    webhookReady: stripeSecretKey(env) !== null && webhookSecret(env) !== null,
    missing,
    duplicates: [...new Set(duplicates)],
  };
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
