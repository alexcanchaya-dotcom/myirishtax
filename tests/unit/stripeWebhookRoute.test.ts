/** @jest-environment node */
const mockConstructEvent = jest.fn();
const mockRetrieve = jest.fn();
const mockUserUpdate = jest.fn();

jest.mock('stripe', () => ({
  __esModule: true,
  default: function () {
    return { webhooks: { constructEvent: mockConstructEvent }, subscriptions: { retrieve: mockRetrieve } };
  },
}));
jest.mock('@prisma/client', () => ({
  PrismaClient: function () {
    return { user: { update: mockUserUpdate } };
  },
}));

import { POST } from '../../app/api/stripe/webhook/route';

const ENV = {
  STRIPE_SECRET_KEY: 'sk_test_51Habcdef123456',
  STRIPE_WEBHOOK_SECRET: 'whsec_abcdef123456',
  STRIPE_PRICE_ID_PREMIUM: 'price_prem_month',
  STRIPE_PRICE_ID_PROFESSIONAL: 'price_pro_month',
};
const KEYS = Object.keys(ENV);
const saved: Record<string, string | undefined> = {};
const call = (headers: Record<string, string> = { 'stripe-signature': 't=1,v1=abc' }) =>
  POST(new Request('https://x.test/api/stripe/webhook', { method: 'POST', body: '{}', headers }));
const setEnv = (e: Record<string, string | undefined>) => KEYS.forEach((k) => (e[k] === undefined ? delete process.env[k] : (process.env[k] = e[k])));
const sub = (priceId: string, status = 'active', extra = {}) => ({
  id: 'sub_1',
  customer: 'cus_1',
  status,
  current_period_start: 1_800_000_000,
  current_period_end: 1_802_600_000,
  items: { data: [{ price: { id: priceId } }] },
  ...extra,
});

beforeEach(() => {
  KEYS.forEach((k) => (saved[k] = process.env[k]));
  [mockConstructEvent, mockRetrieve, mockUserUpdate].forEach((m) => m.mockReset());
  mockUserUpdate.mockResolvedValue({});
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  setEnv(ENV);
});
afterEach(() => {
  KEYS.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])));
  jest.restoreAllMocks();
});

describe('webhook fails closed', () => {
  it('503 and no processing when the signing secret is missing (old code fell back to "whsec_placeholder")', async () => {
    setEnv({ ...ENV, STRIPE_WEBHOOK_SECRET: undefined });
    expect((await call()).status).toBe(503);
    expect(mockConstructEvent).not.toHaveBeenCalled();
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });

  it('503 when the secret is the well-known placeholder', async () => {
    setEnv({ ...ENV, STRIPE_WEBHOOK_SECRET: 'whsec_placeholder' });
    expect((await call()).status).toBe(503);
    expect(mockConstructEvent).not.toHaveBeenCalled();
  });

  it('503 when the Stripe key is missing', async () => {
    setEnv({ ...ENV, STRIPE_SECRET_KEY: undefined });
    expect((await call()).status).toBe(503);
  });

  it('400 without a signature header, and on a bad signature', async () => {
    expect((await call({})).status).toBe(400);
    mockConstructEvent.mockImplementation(() => {
      throw new Error('bad sig');
    });
    expect((await call()).status).toBe(400);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
});

describe('checkout.session.completed', () => {
  const completed = (extra = {}) => ({
    type: 'checkout.session.completed',
    data: { object: { id: 'cs_1', mode: 'subscription', subscription: 'sub_1', customer: 'cus_1', client_reference_id: 'u1', customer_email: 'a@example.test', ...extra } },
  });

  it('upgrades the referenced user to the tier that price buys', async () => {
    mockConstructEvent.mockReturnValue(completed());
    mockRetrieve.mockResolvedValue(sub('price_pro_month'));
    const res = await call();
    expect(res.status).toBe(200);
    const arg = mockUserUpdate.mock.calls[0][0];
    expect(arg.where).toEqual({ id: 'u1' });
    expect(arg.data).toMatchObject({
      stripeCustomerId: 'cus_1',
      stripeSubscriptionId: 'sub_1',
      stripePriceId: 'price_pro_month',
      subscriptionTier: 'PROFESSIONAL',
      subscriptionStatus: 'active',
    });
    expect(arg.data.subscriptionEnd).toEqual(new Date(1_802_600_000 * 1000));
  });

  it('falls back to the email when there is no client reference', async () => {
    mockConstructEvent.mockReturnValue(completed({ client_reference_id: null }));
    mockRetrieve.mockResolvedValue(sub('price_prem_month'));
    await call();
    expect(mockUserUpdate.mock.calls[0][0].where).toEqual({ email: 'a@example.test' });
    expect(mockUserUpdate.mock.calls[0][0].data.subscriptionTier).toBe('PREMIUM');
  });

  it('a price this site does not sell grants nothing (old code defaulted to Premium)', async () => {
    mockConstructEvent.mockReturnValue(completed());
    mockRetrieve.mockResolvedValue(sub('price_some_other_product'));
    const res = await call();
    expect(res.status).toBe(200);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });

  it('400 with no way to tell which user paid (so it is visible and retried), and ignores non-subscription sessions', async () => {
    mockConstructEvent.mockReturnValue(completed({ client_reference_id: null, customer_email: null }));
    mockRetrieve.mockResolvedValue(sub('price_pro_month'));
    expect((await call()).status).toBe(400);
    mockConstructEvent.mockReturnValue(completed({ mode: 'payment', subscription: null }));
    expect((await call()).status).toBe(200);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });

  it('a subscription that is not active yet does not unlock (status is mapped, not forced to active)', async () => {
    mockConstructEvent.mockReturnValue(completed());
    mockRetrieve.mockResolvedValue(sub('price_pro_month', 'incomplete'));
    await call();
    expect(mockUserUpdate.mock.calls[0][0].data.subscriptionStatus).toBe('inactive');
  });
});

describe('subscription lifecycle', () => {
  it('updated: tier and status follow the subscription', async () => {
    mockConstructEvent.mockReturnValue({ type: 'customer.subscription.updated', data: { object: sub('price_prem_month', 'past_due') } });
    expect((await call()).status).toBe(200);
    expect(mockUserUpdate.mock.calls[0][0]).toMatchObject({
      where: { stripeCustomerId: 'cus_1' },
      data: { subscriptionTier: 'PREMIUM', subscriptionStatus: 'past_due' },
    });
  });

  it('updated to canceled drops to FREE / cancelled', async () => {
    mockConstructEvent.mockReturnValue({ type: 'customer.subscription.updated', data: { object: sub('price_pro_month', 'canceled') } });
    await call();
    expect(mockUserUpdate.mock.calls[0][0].data).toMatchObject({ subscriptionTier: 'FREE', subscriptionStatus: 'cancelled' });
  });

  it('updated for an unknown price changes nothing', async () => {
    mockConstructEvent.mockReturnValue({ type: 'customer.subscription.updated', data: { object: sub('price_other') } });
    expect((await call()).status).toBe(200);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });

  it('deleted: back to FREE / cancelled', async () => {
    mockConstructEvent.mockReturnValue({ type: 'customer.subscription.deleted', data: { object: sub('price_pro_month') } });
    await call();
    expect(mockUserUpdate.mock.calls[0][0]).toEqual({
      where: { stripeCustomerId: 'cus_1' },
      data: { subscriptionTier: 'FREE', subscriptionStatus: 'cancelled' },
    });
  });

  it('payment failed: past_due', async () => {
    mockConstructEvent.mockReturnValue({ type: 'invoice.payment_failed', data: { object: { customer: 'cus_1' } } });
    await call();
    expect(mockUserUpdate.mock.calls[0][0].data).toEqual({ subscriptionStatus: 'past_due' });
  });

  it('500 (so Stripe retries) when the database update fails, e.g. the event arrived before checkout completed', async () => {
    mockConstructEvent.mockReturnValue({ type: 'customer.subscription.updated', data: { object: sub('price_pro_month') } });
    mockUserUpdate.mockRejectedValue(new Error('Record not found'));
    expect((await call()).status).toBe(500);
  });

  it('other event types are acknowledged and ignored', async () => {
    mockConstructEvent.mockReturnValue({ type: 'customer.created', data: { object: {} } });
    const res = await call();
    expect(res.status).toBe(200);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
});
