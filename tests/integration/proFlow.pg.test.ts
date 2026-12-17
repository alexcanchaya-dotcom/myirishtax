/**
 * @jest-environment node
 *
 * Runs the real saved-calculation and webhook route handlers against a REAL PostgreSQL database, with the real
 * Prisma client and the baseline migration applied. Skipped unless TEST_DATABASE_URL is set, so the normal
 * `npm test` (and CI) is unchanged and needs no database:
 *
 *   TEST_DATABASE_URL=postgresql://postgres@localhost:5432/myirishtax_test npx prisma migrate deploy   # DIRECT_URL too
 *   TEST_DATABASE_URL=postgresql://postgres@localhost:5432/myirishtax_test npx jest tests/integration/proFlow.pg
 *
 * Only the session lookup (next-auth getServerSession) is stubbed; everything else is real.
 */
const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;

let currentUserId: string | null = null;
jest.mock('next-auth', () => ({
  getServerSession: async () => (currentUserId ? { user: { id: currentUserId, subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' } } : null),
}));
jest.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));

run('Pro flow against real Postgres', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let db: any, save: any, byId: any, webhook: any, Stripe: any;
  const stamp = Date.now();
  const emails = { premium: `premium-${stamp}@example.test`, free: `free-${stamp}@example.test`, other: `other-${stamp}@example.test` };
  const ids: Record<string, string> = {};
  const body = { name: 'CGT test', type: 'CGT', data: { inputs: { disposalDate: '2026-11-20' }, result: { supported: true, cgtDue: 1 } } };
  const post = (b: unknown = body) => save.POST(new Request('https://x.test/api/calculations/save', { method: 'POST', body: JSON.stringify(b) }));
  const list = async () => (await (await save.GET(new Request('https://x.test/api/calculations/save'))).json()).calculations as { id: string }[];
  const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    process.env.STRIPE_SECRET_KEY = 'sk_test_51Habcdef123456';
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_testsecret123456';
    process.env.STRIPE_PRICE_ID_PREMIUM = 'price_prem_month';
    process.env.STRIPE_PRICE_ID_PROFESSIONAL = 'price_pro_month';
    db = (await import('../../lib/db')).prisma;
    save = await import('../../app/api/calculations/save/route');
    byId = await import('../../app/api/calculations/[id]/route');
    webhook = await import('../../app/api/stripe/webhook/route');
    Stripe = (await import('stripe')).default;
    const mk = (email: string, tier: string, status: string, extra = {}) =>
      db.user.create({ data: { email, name: email.split('@')[0], subscriptionTier: tier, subscriptionStatus: status, ...extra } });
    ids.premium = (await mk(emails.premium, 'PREMIUM', 'active', { stripeCustomerId: `cus_premium_${stamp}` })).id;
    ids.free = (await mk(emails.free, 'FREE', 'inactive', { stripeCustomerId: `cus_free_${stamp}` })).id;
    ids.other = (await mk(emails.other, 'PREMIUM', 'active')).id;
  });

  afterAll(async () => {
    if (!db) return;
    await db.user.deleteMany({ where: { email: { in: Object.values(emails) } } });
    await db.$disconnect();
  });

  it('FREE cannot save (403); signed out gets 401', async () => {
    currentUserId = null;
    expect((await post()).status).toBe(401);
    currentUserId = ids.free;
    expect((await post()).status).toBe(403);
    expect(await list()).toHaveLength(0);
  });

  it('Premium saves up to 10 and is stopped at the 11th; imported trades do not count', async () => {
    currentUserId = ids.premium;
    await db.savedCalculation.create({ data: { userId: ids.premium, name: 'T212 import', type: 'INVESTMENT_IMPORT', data: '{}' } });
    for (let i = 0; i < 10; i++) expect((await post({ ...body, name: `CGT ${i}` })).status).toBe(200);
    const res = await post();
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Maximum of 10 saved calculations reached');
    const rows = await list();
    expect(rows).toHaveLength(10); // the import row is not listed
  });

  it('opens a saved calculation, keeps users apart, and deleting frees a slot', async () => {
    currentUserId = ids.premium;
    const [first] = await list();
    const got = await byId.GET(new Request('https://x.test/x'), ctx(first.id));
    expect(got.status).toBe(200);
    expect((await got.json()).data).toEqual(body.data);

    currentUserId = ids.other;
    expect((await byId.GET(new Request('https://x.test/x'), ctx(first.id))).status).toBe(404);
    expect((await byId.DELETE(new Request('https://x.test/x', { method: 'DELETE' }), ctx(first.id))).status).toBe(404);
    expect(await list()).toHaveLength(0);

    currentUserId = ids.premium;
    expect((await byId.DELETE(new Request('https://x.test/x', { method: 'DELETE' }), ctx(first.id))).status).toBe(200);
    expect((await post()).status).toBe(200);
  });

  it('a signed Stripe webhook upgrades the FREE account in the database, and saving then works at once', async () => {
    const stripe = new Stripe('sk_test_51Habcdef123456');
    const payload = JSON.stringify({
      id: 'evt_test_pg',
      object: 'event',
      type: 'customer.subscription.updated',
      data: { object: { id: 'sub_pg', object: 'subscription', customer: `cus_free_${stamp}`, status: 'active', current_period_end: 1_802_600_000, items: { data: [{ price: { id: 'price_pro_month' } }] } } },
    });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_testsecret123456' });
    const res = await webhook.POST(new Request('https://x.test/api/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': header } }));
    expect(res.status).toBe(200);
    const row = await db.user.findUnique({ where: { id: ids.free } });
    expect(row).toMatchObject({ subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active' });
    currentUserId = ids.free;
    expect((await post()).status).toBe(200);
    expect(await list()).toHaveLength(1);
  });

  it('a cancellation webhook takes saving away again', async () => {
    const stripe = new Stripe('sk_test_51Habcdef123456');
    const payload = JSON.stringify({
      id: 'evt_test_pg2',
      object: 'event',
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_pg', object: 'subscription', customer: `cus_free_${stamp}`, status: 'canceled', items: { data: [{ price: { id: 'price_pro_month' } }] } } },
    });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_testsecret123456' });
    expect((await webhook.POST(new Request('https://x.test/api/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': header } }))).status).toBe(200);
    currentUserId = ids.free;
    expect((await post()).status).toBe(403);
  });
});
