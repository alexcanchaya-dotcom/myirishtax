import {
  checkoutReturnUrls,
  isCheckoutConfigured,
  priceIdFor,
  siteBaseUrl,
  siteStatusFor,
  stripeSecretKey,
  tierForPriceId,
  webhookSecret,
} from '../../lib/billing/plans';

const env = {
  NEXT_PUBLIC_STRIPE_ENABLED: 'true',
  STRIPE_SECRET_KEY: 'sk_test_51Habcdef123456',
  STRIPE_WEBHOOK_SECRET: 'whsec_abcdef123456',
  STRIPE_PRICE_ID_PREMIUM: 'price_prem_month',
  STRIPE_PRICE_ID_PROFESSIONAL: 'price_pro_month',
  STRIPE_PRICE_ID_PROFESSIONAL_YEARLY: 'price_pro_year',
  NEXTAUTH_URL: 'https://www.myirishtax.com/',
};

describe('keys and secrets', () => {
  it('rejects missing and placeholder values (the old code fell back to known placeholder strings)', () => {
    expect(stripeSecretKey({})).toBeNull();
    expect(stripeSecretKey({ STRIPE_SECRET_KEY: 'sk_test_placeholder' })).toBeNull();
    expect(stripeSecretKey({ STRIPE_SECRET_KEY: 'sk_test_...' })).toBeNull();
    expect(stripeSecretKey({ STRIPE_SECRET_KEY: 'pk_test_51Habcdef123456' })).toBeNull();
    expect(webhookSecret({})).toBeNull();
    expect(webhookSecret({ STRIPE_WEBHOOK_SECRET: 'whsec_placeholder' })).toBeNull();
    expect(webhookSecret({ STRIPE_WEBHOOK_SECRET: 'whsec_...' })).toBeNull();
    expect(stripeSecretKey(env)).toBe('sk_test_51Habcdef123456');
    expect(webhookSecret(env)).toBe('whsec_abcdef123456');
  });
});

describe('prices and tiers', () => {
  it('finds the configured price for a plan and interval, and null when not configured', () => {
    expect(priceIdFor('premium', 'month', env)).toBe('price_prem_month');
    expect(priceIdFor('professional', 'year', env)).toBe('price_pro_year');
    expect(priceIdFor('premium', 'year', env)).toBeNull();
    expect(priceIdFor('premium', 'month', { STRIPE_PRICE_ID_PREMIUM: 'price_...' })).toBeNull();
  });

  it('maps only prices this site sells to a tier; anything else is null (not Premium by default)', () => {
    expect(tierForPriceId('price_prem_month', env)).toBe('PREMIUM');
    expect(tierForPriceId('price_pro_month', env)).toBe('PROFESSIONAL');
    expect(tierForPriceId('price_pro_year', env)).toBe('PROFESSIONAL');
    expect(tierForPriceId('price_someone_elses', env)).toBeNull();
    expect(tierForPriceId(undefined, env)).toBeNull();
    expect(tierForPriceId('price_pro_month', {})).toBeNull();
  });
});

describe('return URLs', () => {
  it('uses the site URL from NEXTAUTH_URL without a trailing slash, https only (or localhost)', () => {
    expect(siteBaseUrl(env)).toBe('https://www.myirishtax.com');
    expect(siteBaseUrl({ NEXTAUTH_URL: 'http://localhost:3000' })).toBe('http://localhost:3000');
    expect(siteBaseUrl({ NEXTAUTH_URL: 'http://evil.example' })).toBeNull();
    expect(siteBaseUrl({})).toBeNull();
    expect(siteBaseUrl({ NEXTAUTH_URL: 'undefined' })).toBeNull();
  });

  it('success and cancel return to the subscription page, not "undefined/..."', () => {
    expect(checkoutReturnUrls('https://www.myirishtax.com')).toEqual({
      success: 'https://www.myirishtax.com/dashboard/subscription?checkout=success',
      cancel: 'https://www.myirishtax.com/dashboard/subscription?checkout=cancelled',
    });
  });
});

describe('isCheckoutConfigured', () => {
  it('needs the flag, a real secret key and a site URL', () => {
    expect(isCheckoutConfigured(env)).toBe(true);
    expect(isCheckoutConfigured({})).toBe(false);
    expect(isCheckoutConfigured({ ...env, NEXT_PUBLIC_STRIPE_ENABLED: undefined })).toBe(false);
    expect(isCheckoutConfigured({ ...env, NEXT_PUBLIC_STRIPE_ENABLED: 'false' })).toBe(false);
    expect(isCheckoutConfigured({ ...env, STRIPE_SECRET_KEY: 'sk_test_placeholder' })).toBe(false);
    expect(isCheckoutConfigured({ ...env, NEXTAUTH_URL: undefined })).toBe(false);
  });
});

describe('siteStatusFor', () => {
  it('only an active or trialing subscription unlocks; Stripe "canceled" becomes the site\'s "cancelled"', () => {
    expect(siteStatusFor('active')).toBe('active');
    expect(siteStatusFor('trialing')).toBe('active');
    expect(siteStatusFor('past_due')).toBe('past_due');
    expect(siteStatusFor('canceled')).toBe('cancelled');
    expect(siteStatusFor('unpaid')).toBe('inactive');
    expect(siteStatusFor('incomplete')).toBe('inactive');
  });
});
