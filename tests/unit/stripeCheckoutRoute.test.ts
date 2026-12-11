/** @jest-environment node */
const mockCreate = jest.fn();
const mockGetServerSession = jest.fn();
const mockStripeCtor = jest.fn();

jest.mock('stripe', () => ({
  __esModule: true,
  default: function (...args: unknown[]) {
    mockStripeCtor(...args);
    return { checkout: { sessions: { create: mockCreate } } };
  },
}));
jest.mock('next-auth', () => ({ getServerSession: (...a: unknown[]) => mockGetServerSession(...a) }));
jest.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));

import { POST } from '../../app/api/stripe/checkout/route';

const ON = {
  NEXT_PUBLIC_STRIPE_ENABLED: 'true',
  STRIPE_SECRET_KEY: 'sk_test_51Habcdef123456',
  STRIPE_PRICE_ID_PREMIUM: 'price_prem_month',
  STRIPE_PRICE_ID_PROFESSIONAL: 'price_pro_month',
  STRIPE_PRICE_ID_PROFESSIONAL_YEARLY: 'price_pro_year',
  NEXTAUTH_URL: 'https://www.myirishtax.com',
};
const KEYS = Object.keys(ON);
const saved: Record<string, string | undefined> = {};
const free = { user: { id: 'u1', email: 'a@example.test', subscriptionTier: 'FREE', subscriptionStatus: 'inactive', stripeCustomerId: null } };
const post = (body: unknown) =>
  POST(new Request('https://x.test/api/stripe/checkout', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
const setEnv = (e: Record<string, string | undefined>) => KEYS.forEach((k) => (e[k] === undefined ? delete process.env[k] : (process.env[k] = e[k])));

beforeEach(() => {
  KEYS.forEach((k) => (saved[k] = process.env[k]));
  mockCreate.mockReset();
  mockGetServerSession.mockReset();
  mockStripeCtor.mockReset();
  setEnv(ON);
});
afterEach(() => KEYS.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]))));

describe('POST /api/stripe/checkout: off by default', () => {
  it('503 with no env at all, and never loads the session or Stripe', async () => {
    setEnv({});
    const res = await post({ plan: 'professional' });
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe('Card payments are not available yet');
    expect(mockGetServerSession).not.toHaveBeenCalled();
    expect(mockStripeCtor).not.toHaveBeenCalled();
  });

  it('503 when the flag is on but the key is a placeholder', async () => {
    setEnv({ ...ON, STRIPE_SECRET_KEY: 'sk_test_placeholder' });
    expect((await post({ plan: 'professional' })).status).toBe(503);
  });

  it('503 when the flag is off even with real keys', async () => {
    setEnv({ ...ON, NEXT_PUBLIC_STRIPE_ENABLED: 'false' });
    expect((await post({ plan: 'professional' })).status).toBe(503);
  });
});

describe('POST /api/stripe/checkout: configured', () => {
  it('401 when signed out', async () => {
    mockGetServerSession.mockResolvedValue(null);
    expect((await post({ plan: 'professional' })).status).toBe(401);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('400 for bad JSON, an unknown plan or an unknown interval', async () => {
    mockGetServerSession.mockResolvedValue(free);
    expect((await post('not json')).status).toBe(400);
    expect((await post({ plan: 'enterprise' })).status).toBe(400);
    expect((await post({})).status).toBe(400);
    expect((await post({ plan: 'premium', interval: 'week' })).status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('503 when that plan has no price configured (yearly Premium here)', async () => {
    mockGetServerSession.mockResolvedValue(free);
    const res = await post({ plan: 'premium', interval: 'year' });
    expect(res.status).toBe(503);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('409 when the user already has that plan or higher', async () => {
    mockGetServerSession.mockResolvedValue({ user: { ...free.user, subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' } });
    expect((await post({ plan: 'premium' })).status).toBe(409);
    expect((await post({ plan: 'professional' })).status).toBe(409);
    mockGetServerSession.mockResolvedValue({ user: { ...free.user, subscriptionTier: 'PREMIUM', subscriptionStatus: 'active' } });
    expect((await post({ plan: 'premium' })).status).toBe(409);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('a lapsed Premium user can start a new checkout', async () => {
    mockGetServerSession.mockResolvedValue({ user: { ...free.user, subscriptionTier: 'PREMIUM', subscriptionStatus: 'cancelled' } });
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/abc' });
    expect((await post({ plan: 'premium' })).status).toBe(200);
  });

  it('creates a subscription checkout with the right price, return URLs and user reference', async () => {
    mockGetServerSession.mockResolvedValue(free);
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/abc' });
    const res = await post({ plan: 'professional', interval: 'year' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: 'https://checkout.stripe.com/c/pay/abc' });
    const args = mockCreate.mock.calls[0][0];
    expect(args.mode).toBe('subscription');
    expect(args.line_items).toEqual([{ price: 'price_pro_year', quantity: 1 }]);
    expect(args.success_url).toBe('https://www.myirishtax.com/dashboard/subscription?checkout=success');
    expect(args.cancel_url).toBe('https://www.myirishtax.com/dashboard/subscription?checkout=cancelled');
    expect(args.client_reference_id).toBe('u1');
    expect(args.metadata).toEqual({ userId: 'u1', plan: 'professional' });
    expect(args.customer_email).toBe('a@example.test');
    expect(args.customer).toBeUndefined();
  });

  it('reuses the Stripe customer for someone who already has one', async () => {
    mockGetServerSession.mockResolvedValue({ user: { ...free.user, stripeCustomerId: 'cus_123' } });
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/abc' });
    await post({ plan: 'premium' });
    const args = mockCreate.mock.calls[0][0];
    expect(args.customer).toBe('cus_123');
    expect(args.customer_email).toBeUndefined();
  });

  it('the price comes from the server plan, never from the request', async () => {
    mockGetServerSession.mockResolvedValue(free);
    mockCreate.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/abc' });
    await post({ plan: 'premium', price: 'price_cheap', priceId: 'price_cheap' });
    expect(mockCreate.mock.calls[0][0].line_items[0].price).toBe('price_prem_month');
  });

  it('502 with a plain message (no Stripe details) when Stripe fails or returns no URL', async () => {
    mockGetServerSession.mockResolvedValue(free);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockCreate.mockRejectedValue(new Error('sk_test_secret details'));
    let res = await post({ plan: 'premium' });
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('sk_test');
    mockCreate.mockResolvedValue({ url: null });
    res = await post({ plan: 'premium' });
    expect(res.status).toBe(502);
    spy.mockRestore();
  });
});
