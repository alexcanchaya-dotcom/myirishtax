/** @jest-environment node */
const mockPortalCreate = jest.fn();
const mockGetServerSession = jest.fn();

jest.mock('stripe', () => ({
  __esModule: true,
  default: function () {
    return { billingPortal: { sessions: { create: mockPortalCreate } } };
  },
}));
jest.mock('next-auth', () => ({ getServerSession: (...a: unknown[]) => mockGetServerSession(...a) }));
jest.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));

import { POST } from '../../app/api/stripe/portal/route';

const KEYS = ['STRIPE_SECRET_KEY', 'NEXTAUTH_URL'];
const saved: Record<string, string | undefined> = {};
beforeEach(() => {
  KEYS.forEach((k) => (saved[k] = process.env[k]));
  process.env.STRIPE_SECRET_KEY = 'sk_test_51Habcdef123456';
  process.env.NEXTAUTH_URL = 'https://www.myirishtax.com';
  mockPortalCreate.mockReset();
  mockGetServerSession.mockReset();
});
afterEach(() => KEYS.forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]))));

describe('POST /api/stripe/portal', () => {
  it('503 when Stripe or the site URL is not configured (no "undefined/dashboard" return URL)', async () => {
    delete process.env.NEXTAUTH_URL;
    expect((await POST()).status).toBe(503);
    process.env.NEXTAUTH_URL = 'https://www.myirishtax.com';
    process.env.STRIPE_SECRET_KEY = 'sk_test_placeholder';
    expect((await POST()).status).toBe(503);
    expect(mockPortalCreate).not.toHaveBeenCalled();
  });

  it('401 signed out, 404 with no Stripe customer', async () => {
    mockGetServerSession.mockResolvedValue(null);
    expect((await POST()).status).toBe(401);
    mockGetServerSession.mockResolvedValue({ user: { id: 'u1', stripeCustomerId: null } });
    expect((await POST()).status).toBe(404);
  });

  it('opens the portal for the signed-in user only and returns to the subscription page', async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: 'u1', stripeCustomerId: 'cus_9' } });
    mockPortalCreate.mockResolvedValue({ url: 'https://billing.stripe.com/p/session/x' });
    const res = await POST();
    expect(await res.json()).toEqual({ url: 'https://billing.stripe.com/p/session/x' });
    expect(mockPortalCreate).toHaveBeenCalledWith({
      customer: 'cus_9',
      return_url: 'https://www.myirishtax.com/dashboard/subscription',
    });
  });
});
