/** @jest-environment node */
const mockSession = jest.fn();
const mockCount = jest.fn();
const mockCreate = jest.fn();
const mockUser = jest.fn();
const mockFindMany = jest.fn();

jest.mock('next-auth', () => ({ getServerSession: (...a: unknown[]) => mockSession(...a) }));
jest.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));
jest.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: (...a: unknown[]) => mockUser(...a) },
    savedCalculation: {
      count: (...a: unknown[]) => mockCount(...a),
      create: (...a: unknown[]) => mockCreate(...a),
      findMany: (...a: unknown[]) => mockFindMany(...a),
    },
  },
}));

import { GET, POST } from '../../app/api/calculations/save/route';

const post = (body: unknown) =>
  POST(new Request('https://x.test/api/calculations/save', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }));
const good = { name: 'My CGT', type: 'CGT', data: { inputs: { a: 1 }, result: { supported: true } } };

beforeEach(() => {
  [mockSession, mockCount, mockCreate, mockUser, mockFindMany].forEach((m) => m.mockReset());
  mockSession.mockResolvedValue({ user: { id: 'u1', email: 'a@b.c', subscriptionTier: 'FREE', subscriptionStatus: 'inactive' } });
  mockUser.mockResolvedValue({ subscriptionTier: 'PREMIUM', subscriptionStatus: 'active' });
  mockCount.mockResolvedValue(0);
  mockCreate.mockImplementation(async ({ data }: { data: { name: string; type: string } }) => ({ id: 'c1', name: data.name, type: data.type, createdAt: new Date('2026-12-14') }));
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('POST /api/calculations/save', () => {
  it('401 when signed out; nothing is read or written', async () => {
    mockSession.mockResolvedValue(null);
    expect((await post(good)).status).toBe(401);
    expect(mockCreate).not.toHaveBeenCalled();
  });
  it('saves a CGT calculation for an active Premium account, scoped to the session user', async () => {
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: 'c1', name: 'My CGT', type: 'CGT' });
    const args = mockCreate.mock.calls[0][0].data;
    expect(args.userId).toBe('u1');
    expect(JSON.parse(args.data)).toEqual(good.data);
  });
  it('the plan comes from the database, not the sign-in token (a stale token cannot save, or block saving)', async () => {
    mockSession.mockResolvedValue({ user: { id: 'u1', subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' } });
    mockUser.mockResolvedValue({ subscriptionTier: 'FREE', subscriptionStatus: 'inactive' });
    expect((await post(good)).status).toBe(403);
    expect(mockCreate).not.toHaveBeenCalled();
  });
  it('403 for FREE and for an inactive subscription', async () => {
    mockUser.mockResolvedValue({ subscriptionTier: 'FREE', subscriptionStatus: 'active' });
    expect((await post(good)).status).toBe(403);
    mockUser.mockResolvedValue({ subscriptionTier: 'PREMIUM', subscriptionStatus: 'cancelled' });
    expect((await post(good)).status).toBe(403);
    expect(mockCreate).not.toHaveBeenCalled();
  });
  it('Premium is stopped at 10, Professional at 999; imports are not counted', async () => {
    mockCount.mockResolvedValue(10);
    const res = await post(good);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Maximum of 10 saved calculations reached');
    expect(mockCount).toHaveBeenCalledWith({ where: { userId: 'u1', type: { not: 'INVESTMENT_IMPORT' } } });
    mockUser.mockResolvedValue({ subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' });
    expect((await post(good)).status).toBe(200);
    mockCount.mockResolvedValue(999);
    expect((await post(good)).status).toBe(400);
  });
  it('rejects bad input without writing: unknown type, empty name, oversize data', async () => {
    expect((await post({ ...good, type: 'INVESTMENT_IMPORT' })).status).toBe(400);
    expect((await post({ ...good, name: '   ' })).status).toBe(400);
    expect((await post({ ...good, name: 'x'.repeat(101) })).status).toBe(400);
    expect((await post({ ...good, data: { blob: 'x'.repeat(60_000) } })).status).toBe(413);
    expect(mockCreate).not.toHaveBeenCalled();
  });
});

describe('GET /api/calculations/save', () => {
  it('lists only the signed-in user\'s saved calculations, never imported trades', async () => {
    mockFindMany.mockResolvedValue([]);
    const res = await GET(new Request('https://x.test/api/calculations/save'));
    expect(res.status).toBe(200);
    expect(mockFindMany.mock.calls[0][0].where).toEqual({ userId: 'u1', type: { not: 'INVESTMENT_IMPORT' } });
  });
});
