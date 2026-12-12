/** @jest-environment node */
const mockFindUnique = jest.fn();

jest.mock('@prisma/client', () => ({
  PrismaClient: function () {
    return { user: { findUnique: mockFindUnique } };
  },
}));
jest.mock('@next-auth/prisma-adapter', () => ({ PrismaAdapter: () => ({}) }));

import { authOptions } from '../../lib/auth/authOptions';

const jwt = authOptions.callbacks!.jwt!;
const baseToken = { id: 'u1', subscriptionTier: 'FREE', subscriptionStatus: 'inactive', stripeCustomerId: null };

beforeEach(() => mockFindUnique.mockReset());

describe('session token plan', () => {
  it('update() from the browser cannot grant a paid plan: the plan comes from the database', async () => {
    mockFindUnique.mockResolvedValue({ subscriptionTier: 'FREE', subscriptionStatus: 'inactive', stripeCustomerId: null });
    const token: any = await jwt({
      token: { ...baseToken } as any,
      trigger: 'update',
      session: { subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' },
    } as any);
    expect(token.subscriptionTier).toBe('FREE');
    expect(token.subscriptionStatus).toBe('inactive');
    expect(mockFindUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'u1' } }));
  });

  it('update() picks up a plan the webhook has since written', async () => {
    mockFindUnique.mockResolvedValue({ subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_1' });
    const token: any = await jwt({ token: { ...baseToken } as any, trigger: 'update', session: undefined } as any);
    expect(token).toMatchObject({ subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_1' });
  });

  it('sign-in loads the plan from the database', async () => {
    mockFindUnique.mockResolvedValue({ subscriptionTier: 'PREMIUM', subscriptionStatus: 'active', stripeCustomerId: 'cus_2' });
    const token: any = await jwt({ token: {} as any, user: { id: 'u2' } as any } as any);
    expect(token).toMatchObject({ id: 'u2', subscriptionTier: 'PREMIUM', subscriptionStatus: 'active' });
  });

  it('an ordinary request (no sign-in, no update) does not hit the database or change the plan', async () => {
    const token: any = await jwt({ token: { ...baseToken } as any } as any);
    expect(mockFindUnique).not.toHaveBeenCalled();
    expect(token.subscriptionTier).toBe('FREE');
  });
});
