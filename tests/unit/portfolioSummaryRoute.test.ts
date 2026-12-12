/** @jest-environment node */
const mockGetServerSession = jest.fn();
const mockFindMany = jest.fn();

jest.mock('next-auth', () => ({ getServerSession: (...a: unknown[]) => mockGetServerSession(...a) }));
jest.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({ savedCalculation: { findMany: mockFindMany } })),
}));

import { GET } from '../../app/api/portfolio/summary/route';

const pro = { user: { id: 'user-1', subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' } };
const req = (qs = '') => new Request('https://example.test/api/portfolio/summary' + qs);

beforeEach(() => {
  mockGetServerSession.mockReset();
  mockFindMany.mockReset();
  mockFindMany.mockResolvedValue([]);
});

describe('GET /api/portfolio/summary', () => {
  it('401 when signed out, and never touches the database', async () => {
    mockGetServerSession.mockResolvedValue(null);
    const res = await GET(req('?year=2026'));
    expect(res.status).toBe(401);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it('403 for a free or inactive subscription', async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: 'u', subscriptionTier: 'FREE', subscriptionStatus: 'active' } });
    expect((await GET(req('?year=2026'))).status).toBe(403);
    mockGetServerSession.mockResolvedValue({ user: { id: 'u', subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'canceled' } });
    expect((await GET(req('?year=2026'))).status).toBe(403);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it('400 for a bad year', async () => {
    mockGetServerSession.mockResolvedValue(pro);
    expect((await GET(req('?year=abc'))).status).toBe(400);
    expect((await GET(req('?year=1999'))).status).toBe(400);
  });

  it("only reads the signed-in user's own imports, even if the request names another user", async () => {
    mockGetServerSession.mockResolvedValue(pro);
    const res = await GET(req('?year=2026&userId=someone-else'));
    expect(res.status).toBe(200);
    expect(mockFindMany).toHaveBeenCalledTimes(1);
    expect(mockFindMany.mock.calls[0][0].where).toEqual({ userId: 'user-1', type: 'INVESTMENT_IMPORT' });
  });

  it('returns figures computed from the stored import, uncached', async () => {
    mockGetServerSession.mockResolvedValue(pro);
    const row = (id: string, side: string, date: string, quantity: number, amount: number) => ({
      id, date, description: 'Market ' + side + ' AAA (AAA Inc)', quantity, price: amount / quantity, amount, currency: 'EUR', source: 'trading212',
    });
    mockFindMany.mockResolvedValue([
      { data: JSON.stringify({ exchange: 'trading212', transactions: [row('a', 'buy', '2026-01-10 10:00:00', 100, 1000), row('b', 'sell', '2026-10-07 10:00:00', 100, 11000)] }) },
      { data: 'corrupt' },
    ]);
    const res = await GET(req('?year=2026'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    const body = await res.json();
    expect(body.summary.cgtDue).toBeCloseTo(2706.3, 2);
    expect(body.coverage.importsRead).toBe(1);
  });

  it('500 on a database failure, without leaking details', async () => {
    mockGetServerSession.mockResolvedValue(pro);
    mockFindMany.mockRejectedValue(new Error('secret connection string'));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await GET(req('?year=2026'));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('secret');
    spy.mockRestore();
  });
});
