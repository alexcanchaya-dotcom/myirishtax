/**
 * @jest-environment node
 *
 * Mocked Stripe flow: the Stripe SDK's network calls (checkout session creation and subscription retrieval) are
 * replaced by jest mocks, so nothing leaves the machine and no real key is needed. Webhook signatures are still
 * checked by Stripe's real constructEvent, with events signed by Stripe's own test helper.
 *
 * The database is an in-memory user table behind prisma.user.update, so the webhook's effects (and a duplicate
 * delivery of the same event) can be read back.
 */
const mockCreate = jest.fn();
const mockRetrieve = jest.fn();
const mockGetServerSession = jest.fn();
const mockStripeCtor = jest.fn();

jest.mock('stripe', () => {
  const Actual = jest.requireActual('stripe');
  function MockStripe(this: unknown, ...args: unknown[]) {
    mockStripeCtor(...args);
    const real = new Actual(...args);
    return {
      // real signature verification, no network
      webhooks: real.webhooks,
      checkout: { sessions: { create: (...a: unknown[]) => mockCreate(...a) } },
      subscriptions: { retrieve: (...a: unknown[]) => mockRetrieve(...a) },
    };
  }
  return { __esModule: true, default: MockStripe };
});
jest.mock('next-auth', () => ({ getServerSession: (...a: unknown[]) => mockGetServerSession(...a) }));
jest.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));

type Row = Record<string, unknown> & { id: string; email: string };
const table: Row[] = [];
const mockUserUpdate = jest.fn(async ({ where, data }: { where: { id?: string; email?: string; stripeCustomerId?: string }; data: Record<string, unknown> }) => {
  const row = table.find((r) =>
    where.id !== undefined ? r.id === where.id : where.email !== undefined ? r.email === where.email : r.stripeCustomerId === where.stripeCustomerId,
  );
  if (!row) {
    const err = new Error('Record to update not found.') as Error & { code?: string };
    err.code = 'P2025';
    throw err;
  }
  // unique constraints, as Postgres enforces them
  for (const key of ['stripeCustomerId', 'stripeSubscriptionId']) {
    if (data[key] && table.some((r) => r !== row && r[key] === data[key])) throw new Error('Unique constraint failed on ' + key);
  }
  Object.assign(row, data);
  return { ...row };
});
jest.mock('@prisma/client', () => ({
  PrismaClient: function () {
    return { user: { update: (...a: unknown[]) => (mockUserUpdate as any)(...a) } };
  },
}));

import Stripe from 'stripe';
import { POST as checkout } from '../../app/api/stripe/checkout/route';
import { POST as webhook } from '../../app/api/stripe/webhook/route';

const TEST_KEY = 'sk_test_51Habcdef123456';
const WHSEC = 'whsec_testsecret123456';
const ENV: Record<string, string> = {
  NEXT_PUBLIC_STRIPE_ENABLED: 'true',
  STRIPE_SECRET_KEY: TEST_KEY,
  STRIPE_WEBHOOK_SECRET: WHSEC,
  STRIPE_PRICE_ID_PREMIUM: 'price_prem_month',
  STRIPE_PRICE_ID_PROFESSIONAL: 'price_pro_month',
  STRIPE_PRICE_ID_PREMIUM_YEARLY: 'price_prem_year',
  STRIPE_PRICE_ID_PROFESSIONAL_YEARLY: 'price_pro_year',
  NEXTAUTH_URL: 'https://www.myirishtax.com/',
};
const KEYS = [...Object.keys(ENV), 'STRIPE_LIVE_MODE_APPROVED'];
const saved: Record<string, string | undefined> = {};

const freeUser = (extra: Record<string, unknown> = {}) => ({
  user: { id: 'u_free', email: 'free@example.test', subscriptionTier: 'FREE', subscriptionStatus: 'inactive', stripeCustomerId: null, ...extra },
});
const post = (body: unknown) =>
  checkout(new Request('https://x.test/api/stripe/checkout', { method: 'POST', body: JSON.stringify(body) }));

const signer = new Stripe(TEST_KEY);
let evtSeq = 0;
const sendEvent = (type: string, object: unknown, id = 'evt_mock_' + ++evtSeq) => {
  const payload = JSON.stringify({ id, object: 'event', api_version: '2024-06-20', type, data: { object } });
  const header = signer.webhooks.generateTestHeaderString({ payload, secret: WHSEC });
  return webhook(new Request('https://x.test/api/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': header } }));
};

const subscription = (priceId: string, status = 'active', customer = 'cus_free', id = 'sub_free') => ({
  id,
  object: 'subscription',
  customer,
  status,
  current_period_start: 1_800_000_000,
  current_period_end: 1_802_600_000,
  items: { data: [{ price: { id: priceId } }] },
});
const completedSession = (extra: Record<string, unknown> = {}) => ({
  id: 'cs_free',
  object: 'checkout.session',
  mode: 'subscription',
  subscription: 'sub_free',
  customer: 'cus_free',
  client_reference_id: 'u_free',
  customer_email: 'free@example.test',
  ...extra,
});
const user = (id: string) => table.find((r) => r.id === id)!;

beforeEach(() => {
  KEYS.forEach((k) => (saved[k] = process.env[k]));
  KEYS.forEach((k) => delete process.env[k]);
  Object.assign(process.env, ENV);
  [mockCreate, mockRetrieve, mockGetServerSession, mockStripeCtor].forEach((m) => m.mockReset());
  mockUserUpdate.mockClear();
  table.length = 0;
  table.push(
    { id: 'u_free', email: 'free@example.test', subscriptionTier: 'FREE', subscriptionStatus: 'inactive', stripeCustomerId: null, stripeSubscriptionId: null },
    { id: 'u_other', email: 'other@example.test', subscriptionTier: 'FREE', subscriptionStatus: 'inactive', stripeCustomerId: null, stripeSubscriptionId: null },
  );
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  KEYS.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])));
  jest.restoreAllMocks();
});

describe('mocked Stripe checkout for a signed-in FREE user', () => {
  it('returns 200 with the Stripe session URL and uses the test key', async () => {
    mockGetServerSession.mockResolvedValue(freeUser());
    mockCreate.mockResolvedValue({ id: 'cs_free', url: 'https://checkout.stripe.com/c/pay/cs_test_free' });
    const res = await post({ plan: 'premium' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: 'https://checkout.stripe.com/c/pay/cs_test_free' });
    expect(mockStripeCtor).toHaveBeenCalledTimes(1);
    expect(mockStripeCtor.mock.calls[0][0]).toBe(TEST_KEY);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['premium', undefined, 'price_prem_month'],
    ['premium', 'month', 'price_prem_month'],
    ['premium', 'year', 'price_prem_year'],
    ['professional', undefined, 'price_pro_month'],
    ['professional', 'month', 'price_pro_month'],
    ['professional', 'year', 'price_pro_year'],
  ])('price-to-plan mapping: %s / %s buys %s', async (plan, interval, price) => {
    mockGetServerSession.mockResolvedValue(freeUser());
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/x' });
    const res = await post(interval === undefined ? { plan } : { plan, interval });
    expect(res.status).toBe(200);
    const args = mockCreate.mock.calls[0][0];
    expect(args.line_items).toEqual([{ price, quantity: 1 }]);
    expect(args.mode).toBe('subscription');
    expect(args.metadata).toEqual({ userId: 'u_free', plan });
  });

  it('success and cancel URLs point back to the site, with the trailing slash of NEXTAUTH_URL removed', async () => {
    mockGetServerSession.mockResolvedValue(freeUser());
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/x' });
    await post({ plan: 'professional' });
    const args = mockCreate.mock.calls[0][0];
    expect(args.success_url).toBe('https://www.myirishtax.com/dashboard/subscription?checkout=success');
    expect(args.cancel_url).toBe('https://www.myirishtax.com/dashboard/subscription?checkout=cancelled');
  });

  it('return URLs follow NEXTAUTH_URL (a preview deployment URL, for example)', async () => {
    process.env.NEXTAUTH_URL = 'https://preview-abc.example.test';
    mockGetServerSession.mockResolvedValue(freeUser());
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/x' });
    await post({ plan: 'premium' });
    expect(mockCreate.mock.calls[0][0].success_url).toBe('https://preview-abc.example.test/dashboard/subscription?checkout=success');
    expect(mockCreate.mock.calls[0][0].cancel_url).toBe('https://preview-abc.example.test/dashboard/subscription?checkout=cancelled');
  });

  it('a first-time FREE user (no Stripe customer yet) is sent with customer_email and the user reference', async () => {
    mockGetServerSession.mockResolvedValue(freeUser());
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/x' });
    await post({ plan: 'premium' });
    const args = mockCreate.mock.calls[0][0];
    expect(args.customer_email).toBe('free@example.test');
    expect(args.customer).toBeUndefined();
    expect(args.client_reference_id).toBe('u_free');
    expect(args.subscription_data).toEqual({ metadata: { userId: 'u_free' } });
  });

  it('customer reuse: a returning user who cancelled reuses the stored Stripe customer instead of creating another', async () => {
    mockGetServerSession.mockResolvedValue(freeUser({ subscriptionTier: 'PREMIUM', subscriptionStatus: 'cancelled', stripeCustomerId: 'cus_existing' }));
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/x' });
    const res = await post({ plan: 'professional' });
    expect(res.status).toBe(200);
    const args = mockCreate.mock.calls[0][0];
    expect(args.customer).toBe('cus_existing');
    expect(args.customer_email).toBeUndefined();
    expect(args.client_reference_id).toBe('u_free');
  });

  it('a FREE user with a stored customer (for example after a failed first payment) also reuses it', async () => {
    mockGetServerSession.mockResolvedValue(freeUser({ stripeCustomerId: 'cus_old' }));
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/x' });
    expect((await post({ plan: 'premium' })).status).toBe(200);
    expect(mockCreate.mock.calls[0][0].customer).toBe('cus_old');
  });

  it('502 when the mocked Stripe call fails, and the database is not touched', async () => {
    mockGetServerSession.mockResolvedValue(freeUser());
    mockCreate.mockRejectedValue(new Error('Invalid API Key provided'));
    expect((await post({ plan: 'premium' })).status).toBe(502);
    expect(mockUserUpdate).not.toHaveBeenCalled();
  });
});

describe('mocked Stripe webhook lifecycle (signed events, in-memory users)', () => {
  it('checkout.session.completed upgrades the FREE user to the tier the price buys', async () => {
    mockRetrieve.mockResolvedValue(subscription('price_pro_month'));
    const res = await sendEvent('checkout.session.completed', completedSession());
    expect(res.status).toBe(200);
    expect(mockRetrieve).toHaveBeenCalledWith('sub_free');
    expect(user('u_free')).toMatchObject({
      subscriptionTier: 'PROFESSIONAL',
      subscriptionStatus: 'active',
      stripeCustomerId: 'cus_free',
      stripeSubscriptionId: 'sub_free',
      stripePriceId: 'price_pro_month',
      subscriptionStart: new Date(1_800_000_000 * 1000),
      subscriptionEnd: new Date(1_802_600_000 * 1000),
    });
    expect(user('u_other').subscriptionTier).toBe('FREE');
  });

  it('customer.subscription.updated: a plan change to Premium and a past_due status are applied', async () => {
    Object.assign(user('u_free'), { subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_free', stripeSubscriptionId: 'sub_free' });
    expect((await sendEvent('customer.subscription.updated', subscription('price_prem_month'))).status).toBe(200);
    expect(user('u_free')).toMatchObject({ subscriptionTier: 'PREMIUM', subscriptionStatus: 'active', stripePriceId: 'price_prem_month' });
    expect((await sendEvent('customer.subscription.updated', subscription('price_prem_month', 'past_due'))).status).toBe(200);
    expect(user('u_free')).toMatchObject({ subscriptionTier: 'PREMIUM', subscriptionStatus: 'past_due' });
  });

  it('customer.subscription.updated with status canceled drops the user to FREE', async () => {
    Object.assign(user('u_free'), { subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_free' });
    expect((await sendEvent('customer.subscription.updated', subscription('price_pro_month', 'canceled'))).status).toBe(200);
    expect(user('u_free')).toMatchObject({ subscriptionTier: 'FREE', subscriptionStatus: 'cancelled' });
  });

  it('customer.subscription.deleted puts the user back on FREE / cancelled and leaves other users alone', async () => {
    Object.assign(user('u_free'), { subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_free' });
    Object.assign(user('u_other'), { subscriptionTier: 'PREMIUM', subscriptionStatus: 'active', stripeCustomerId: 'cus_other' });
    expect((await sendEvent('customer.subscription.deleted', subscription('price_pro_month', 'canceled'))).status).toBe(200);
    expect(user('u_free')).toMatchObject({ subscriptionTier: 'FREE', subscriptionStatus: 'cancelled' });
    expect(user('u_other')).toMatchObject({ subscriptionTier: 'PREMIUM', subscriptionStatus: 'active' });
  });

  it('full cycle: checkout, upgrade, cancel, then a new checkout reuses the customer', async () => {
    mockRetrieve.mockResolvedValue(subscription('price_prem_month'));
    await sendEvent('checkout.session.completed', completedSession());
    expect(user('u_free').subscriptionTier).toBe('PREMIUM');
    await sendEvent('customer.subscription.deleted', subscription('price_prem_month', 'canceled'));
    expect(user('u_free')).toMatchObject({ subscriptionTier: 'FREE', subscriptionStatus: 'cancelled', stripeCustomerId: 'cus_free' });

    mockGetServerSession.mockResolvedValue(freeUser({ stripeCustomerId: user('u_free').stripeCustomerId, subscriptionStatus: 'cancelled' }));
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/again' });
    expect((await post({ plan: 'premium' })).status).toBe(200);
    expect(mockCreate.mock.calls[0][0].customer).toBe('cus_free');
  });
});

describe('duplicate webhook delivery (Stripe may send the same event more than once)', () => {
  it('the same checkout.session.completed event twice leaves the same state', async () => {
    mockRetrieve.mockResolvedValue(subscription('price_pro_month'));
    expect((await sendEvent('checkout.session.completed', completedSession(), 'evt_dup_1')).status).toBe(200);
    const afterFirst = { ...user('u_free') };
    expect((await sendEvent('checkout.session.completed', completedSession(), 'evt_dup_1')).status).toBe(200);
    expect(user('u_free')).toEqual(afterFirst);
    expect(table).toHaveLength(2);
  });

  it('the same customer.subscription.updated event twice leaves the same state', async () => {
    Object.assign(user('u_free'), { subscriptionTier: 'PREMIUM', subscriptionStatus: 'active', stripeCustomerId: 'cus_free' });
    await sendEvent('customer.subscription.updated', subscription('price_pro_month', 'past_due'), 'evt_dup_2');
    const afterFirst = { ...user('u_free') };
    expect((await sendEvent('customer.subscription.updated', subscription('price_pro_month', 'past_due'), 'evt_dup_2')).status).toBe(200);
    expect(user('u_free')).toEqual(afterFirst);
  });

  it('the same customer.subscription.deleted event twice leaves the same state', async () => {
    Object.assign(user('u_free'), { subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_free' });
    await sendEvent('customer.subscription.deleted', subscription('price_pro_month', 'canceled'), 'evt_dup_3');
    const afterFirst = { ...user('u_free') };
    expect((await sendEvent('customer.subscription.deleted', subscription('price_pro_month', 'canceled'), 'evt_dup_3')).status).toBe(200);
    expect(user('u_free')).toEqual(afterFirst);
    expect(user('u_free')).toMatchObject({ subscriptionTier: 'FREE', subscriptionStatus: 'cancelled' });
  });

  it('a late duplicate of checkout.session.completed after cancellation re-applies the subscription as Stripe reports it now', async () => {
    // The handler keeps no record of processed event ids; it re-reads the subscription from Stripe. If Stripe now
    // reports the subscription as canceled, the duplicate does not re-upgrade the user.
    mockRetrieve.mockResolvedValue(subscription('price_pro_month'));
    await sendEvent('checkout.session.completed', completedSession(), 'evt_late');
    await sendEvent('customer.subscription.deleted', subscription('price_pro_month', 'canceled'));
    mockRetrieve.mockResolvedValue(subscription('price_pro_month', 'canceled'));
    expect((await sendEvent('checkout.session.completed', completedSession(), 'evt_late')).status).toBe(200);
    expect(user('u_free')).toMatchObject({ subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'cancelled' });
  });
});
