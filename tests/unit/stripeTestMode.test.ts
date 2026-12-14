/** @jest-environment node */
const mockUserUpdate = jest.fn();
jest.mock('@prisma/client', () => ({ PrismaClient: function () { return { user: { update: mockUserUpdate } }; } }));

import Stripe from 'stripe';
import { POST } from '../../app/api/stripe/webhook/route';
import { stripeConfigReport, stripeMode, stripeSecretKey, tierForPriceId } from '../../lib/billing/plans';

const TEST_KEY = 'sk_test_51Habcdef123456';
const SECRET = 'whsec_testsecret123456';
const ENV = {
  NEXT_PUBLIC_STRIPE_ENABLED: 'true',
  NEXTAUTH_URL: 'https://www.myirishtax.com',
  STRIPE_SECRET_KEY: TEST_KEY,
  STRIPE_WEBHOOK_SECRET: SECRET,
  STRIPE_PRICE_ID_PREMIUM: 'price_prem_month',
  STRIPE_PRICE_ID_PROFESSIONAL: 'price_pro_month',
  STRIPE_PRICE_ID_PREMIUM_YEARLY: 'price_prem_year',
  STRIPE_PRICE_ID_PROFESSIONAL_YEARLY: 'price_pro_year',
};

describe('Stripe test-mode config: price ids from env, fail closed', () => {
  it('maps every configured price id to its tier, and nothing else', () => {
    expect(tierForPriceId('price_prem_month', ENV)).toBe('PREMIUM');
    expect(tierForPriceId('price_prem_year', ENV)).toBe('PREMIUM');
    expect(tierForPriceId('price_pro_month', ENV)).toBe('PROFESSIONAL');
    expect(tierForPriceId('price_pro_year', ENV)).toBe('PROFESSIONAL');
    expect(tierForPriceId('price_unknown', ENV)).toBeNull();
    expect(tierForPriceId(undefined, ENV)).toBeNull();
  });
  it('a price id configured for both tiers buys nothing (ambiguous)', () => {
    const env = { ...ENV, STRIPE_PRICE_ID_PROFESSIONAL: 'price_prem_month' };
    expect(tierForPriceId('price_prem_month', env)).toBeNull();
    expect(stripeConfigReport(env).duplicates.sort()).toEqual(['STRIPE_PRICE_ID_PREMIUM', 'STRIPE_PRICE_ID_PROFESSIONAL']);
    expect(stripeConfigReport(env).checkoutReady).toBe(false);
  });
  it('with nothing set, nothing is ready and only variable names are reported', () => {
    const r = stripeConfigReport({});
    expect(r).toMatchObject({ mode: null, checkoutReady: false, webhookReady: false, duplicates: [] });
    expect(r.missing).toEqual([
      'NEXT_PUBLIC_STRIPE_ENABLED',
      'STRIPE_SECRET_KEY',
      'STRIPE_WEBHOOK_SECRET',
      'NEXTAUTH_URL',
      'STRIPE_PRICE_ID_PREMIUM',
      'STRIPE_PRICE_ID_PROFESSIONAL',
    ]);
  });
  it('test mode with everything set is ready', () => {
    expect(stripeConfigReport(ENV)).toEqual({ mode: 'test', checkoutReady: true, webhookReady: true, missing: [], duplicates: [] });
  });
  it('placeholder values count as missing', () => {
    const r = stripeConfigReport({ ...ENV, STRIPE_PRICE_ID_PREMIUM: 'price_...', STRIPE_WEBHOOK_SECRET: 'whsec_placeholder' });
    expect(r.missing).toEqual(['STRIPE_WEBHOOK_SECRET', 'STRIPE_PRICE_ID_PREMIUM']);
    expect(r.checkoutReady).toBe(false);
  });
  it('a live key is refused until STRIPE_LIVE_MODE_APPROVED=true (the site owner\'s switch)', () => {
    const live = { ...ENV, STRIPE_SECRET_KEY: 'sk_live_51Habcdef123456' };
    expect(stripeMode(live)).toBe('live');
    expect(stripeSecretKey(live)).toBeNull();
    expect(stripeConfigReport(live)).toMatchObject({ mode: 'live', checkoutReady: false, webhookReady: false });
    expect(stripeConfigReport(live).missing).toContain('STRIPE_LIVE_MODE_APPROVED');
    expect(stripeSecretKey({ ...live, STRIPE_LIVE_MODE_APPROVED: 'true' })).toBe('sk_live_51Habcdef123456');
    expect(stripeSecretKey({ ...live, STRIPE_LIVE_MODE_APPROVED: 'yes' })).toBeNull();
    expect(stripeSecretKey(ENV)).toBe(TEST_KEY);
  });
  it('a key that is neither test nor live is refused', () => {
    expect(stripeSecretKey({ ...ENV, STRIPE_SECRET_KEY: 'sk_other_51Habcdef123456' })).toBeNull();
  });
});

describe('webhook signature, using Stripe\'s own test helper (real verification, no mocks of stripe)', () => {
  const stripe = new Stripe(TEST_KEY);
  const saved: Record<string, string | undefined> = {};
  const event = (type: string, object: unknown) => JSON.stringify({ id: 'evt_test_1', object: 'event', api_version: '2024-06-20', type, data: { object } });
  const sub = (priceId: string, status = 'active') => ({
    id: 'sub_1',
    object: 'subscription',
    customer: 'cus_1',
    status,
    current_period_end: 1_802_600_000,
    items: { data: [{ price: { id: priceId } }] },
  });
  const send = (payload: string, header?: string) =>
    POST(new Request('https://x.test/api/stripe/webhook', { method: 'POST', body: payload, headers: header ? { 'stripe-signature': header } : {} }));
  const sign = (payload: string, secret = SECRET, timestamp?: number) => stripe.webhooks.generateTestHeaderString({ payload, secret, timestamp });

  beforeEach(() => {
    Object.keys(ENV).forEach((k) => (saved[k] = process.env[k]));
    Object.assign(process.env, ENV);
    mockUserUpdate.mockReset();
    mockUserUpdate.mockResolvedValue({});
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    Object.keys(ENV).forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])));
    jest.restoreAllMocks();
  });

  it('a correctly signed event is accepted and upgrades the account through the env price map', async () => {
    const payload = event('customer.subscription.updated', sub('price_pro_month'));
    const res = await send(payload, sign(payload));
    expect(res.status).toBe(200);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { stripeCustomerId: 'cus_1' }, data: expect.objectContaining({ subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' }) }),
    );
  });
  it('a price this site does not sell changes nothing, even when correctly signed', async () => {
    const payload = event('customer.subscription.updated', sub('price_someone_elses'));
    const res = await send(payload, sign(payload));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ignored: 'unknown price' });
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
  it('rejects a signature made with the wrong secret', async () => {
    const payload = event('customer.subscription.updated', sub('price_pro_month'));
    expect((await send(payload, sign(payload, 'whsec_someotherSecret999'))).status).toBe(400);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
  it('rejects a body that was changed after signing', async () => {
    const payload = event('customer.subscription.updated', sub('price_prem_month'));
    const header = sign(payload);
    const tampered = payload.replace('price_prem_month', 'price_pro_month');
    expect((await send(tampered, header)).status).toBe(400);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
  it('rejects a replayed old signature (outside Stripe\'s 5 minute tolerance)', async () => {
    const payload = event('customer.subscription.updated', sub('price_pro_month'));
    const old = Math.floor(Date.now() / 1000) - 3600;
    expect((await send(payload, sign(payload, SECRET, old))).status).toBe(400);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
  it('rejects a missing signature header (400) and an unconfigured webhook (503)', async () => {
    const payload = event('customer.subscription.updated', sub('price_pro_month'));
    expect((await send(payload)).status).toBe(400);
    delete process.env.STRIPE_WEBHOOK_SECRET;
    expect((await send(payload, sign(payload))).status).toBe(503);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
  it('a live key without approval makes the webhook refuse everything (503)', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_live_51Habcdef123456';
    const payload = event('customer.subscription.updated', sub('price_pro_month'));
    expect((await send(payload, sign(payload))).status).toBe(503);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
  it('payment failure and cancellation events are applied when signed', async () => {
    const failed = event('invoice.payment_failed', { id: 'in_1', object: 'invoice', customer: 'cus_1' });
    expect((await send(failed, sign(failed))).status).toBe(200);
    expect(mockUserUpdate).toHaveBeenLastCalledWith({ where: { stripeCustomerId: 'cus_1' }, data: { subscriptionStatus: 'past_due' } });
    const deleted = event('customer.subscription.deleted', sub('price_pro_month', 'canceled'));
    expect((await send(deleted, sign(deleted))).status).toBe(200);
    expect(mockUserUpdate).toHaveBeenLastCalledWith({ where: { stripeCustomerId: 'cus_1' }, data: { subscriptionTier: 'FREE', subscriptionStatus: 'cancelled' } });
  });
});
