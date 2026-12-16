/**
 * @jest-environment node
 *
 * Mocked Google sign-in round trip through NextAuth's own request handler (the same core the
 * /api/auth/[...nextauth] route uses), with the real Prisma adapter, the site's own authOptions callbacks and
 * an in-memory stand-in for the database.
 *
 * Google itself is mocked at the network layer: every HTTPS request openid-client makes (discovery, token
 * exchange, signing keys) is answered locally, and the id_token is signed with a throwaway RSA key generated for
 * the test. Nothing leaves the machine and no real Google client id or secret is used.
 */
import https from 'https';
import http from 'http';
import crypto from 'crypto';
import { EventEmitter } from 'events';

// ---- in-memory database behind Prisma -------------------------------------------------------------
type Row = Record<string, any>;
const mem = { users: [] as Row[], accounts: [] as Row[], seq: 0 };
const pick = (row: Row, select?: Record<string, boolean>) =>
  select ? Object.fromEntries(Object.keys(select).filter((k) => select[k]).map((k) => [k, row[k]])) : { ...row };
const mockDb = {
  user: {
    create: async ({ data }: any) => {
      if (mem.users.some((u) => u.email === data.email)) throw Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
      const row = {
        id: 'user_' + ++mem.seq,
        name: null,
        image: null,
        emailVerified: null,
        password: null,
        subscriptionTier: 'FREE',
        subscriptionStatus: 'inactive',
        stripeCustomerId: null,
        ...data,
      };
      mem.users.push(row);
      return { ...row };
    },
    findUnique: async ({ where, select }: any) => {
      const row = mem.users.find((u) => (where.id !== undefined ? u.id === where.id : u.email === where.email));
      return row ? pick(row, select) : null;
    },
    update: async ({ where, data }: any) => {
      const row = mem.users.find((u) => (where.id !== undefined ? u.id === where.id : u.email === where.email));
      if (!row) throw Object.assign(new Error('not found'), { code: 'P2025' });
      Object.assign(row, data);
      return { ...row };
    },
  },
  account: {
    findUnique: async ({ where }: any) => {
      const { provider, providerAccountId } = where.provider_providerAccountId;
      const acc = mem.accounts.find((a) => a.provider === provider && a.providerAccountId === providerAccountId);
      if (!acc) return null;
      return { ...acc, user: { ...mem.users.find((u) => u.id === acc.userId)! } };
    },
    create: async ({ data }: any) => {
      mem.accounts.push({ id: 'acc_' + ++mem.seq, ...data });
      return { ...data };
    },
  },
};
jest.mock('@prisma/client', () => ({ PrismaClient: function () { return mockDb; } }));

// ---- mocked Google over HTTPS -----------------------------------------------------------------------
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...(publicKey.export({ format: 'jwk' }) as Record<string, unknown>), kid: 'test-kid', use: 'sig', alg: 'RS256' };
const CLIENT_ID = 'test-client-id-123456.apps.example';
const net = { calls: [] as string[], profile: {} as Record<string, unknown>, tokenBodies: [] as string[] };
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
function signIdToken(claims: Record<string, unknown>) {
  const h = b64({ alg: 'RS256', kid: 'test-kid', typ: 'JWT' });
  const p = b64(claims);
  return h + '.' + p + '.' + crypto.sign('RSA-SHA256', Buffer.from(h + '.' + p), privateKey).toString('base64url');
}
const jsonResponse = (status: number, obj: unknown) => {
  const buf = Buffer.from(JSON.stringify(obj));
  return { statusCode: status, headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield buf; } };
};
function fakeRequest(href: string) {
  const req: any = new EventEmitter();
  let body = '';
  Object.assign(req, { setHeader() {}, removeHeader() {}, destroy() {}, write: (b: unknown) => { body += String(b); } });
  req.end = () =>
    setImmediate(() => {
      const u = new URL(href);
      net.calls.push(u.origin + u.pathname);
      let res: any;
      if (u.hostname === 'accounts.google.com' && u.pathname === '/.well-known/openid-configuration') {
        res = jsonResponse(200, {
          issuer: 'https://accounts.google.com',
          authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
          token_endpoint: 'https://oauth2.googleapis.com/token',
          userinfo_endpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
          jwks_uri: 'https://www.googleapis.com/oauth2/v3/certs',
          id_token_signing_alg_values_supported: ['RS256'],
        });
      } else if (u.hostname === 'oauth2.googleapis.com' && u.pathname === '/token') {
        net.tokenBodies.push(body);
        const now = Math.floor(Date.now() / 1000);
        res = jsonResponse(200, {
          access_token: 'mock-access-token',
          token_type: 'Bearer',
          expires_in: 3600,
          id_token: signIdToken({ iss: 'https://accounts.google.com', aud: CLIENT_ID, iat: now, exp: now + 3600, ...net.profile }),
        });
      } else if (u.pathname === '/oauth2/v3/certs') {
        res = jsonResponse(200, { keys: [jwk] });
      } else {
        res = jsonResponse(404, {});
      }
      req.emit('response', res);
    });
  return req;
}
(https as any).request = (href: string) => fakeRequest(href);
(http as any).request = (href: string) => fakeRequest(href);
const realFetch = globalThis.fetch;
(globalThis as any).fetch = async (u: unknown) => { throw new Error('network disabled in test: ' + String(u)); };

// ---- NextAuth ---------------------------------------------------------------------------------------
const ENV = {
  NEXT_PUBLIC_ACCOUNTS_ENABLED: 'true',
  GOOGLE_CLIENT_ID: CLIENT_ID,
  GOOGLE_CLIENT_SECRET: 'test-google-secret-abcdef',
  NEXTAUTH_SECRET: 'test-nextauth-secret-0123456789abcdef',
  NEXTAUTH_URL: 'http://localhost:3000',
};
const saved: Record<string, string | undefined> = {};
beforeAll(() => {
  Object.keys(ENV).forEach((k) => (saved[k] = process.env[k]));
  Object.assign(process.env, ENV);
});
afterAll(() => {
  Object.keys(ENV).forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k])));
  globalThis.fetch = realFetch;
});
beforeEach(() => {
  mem.users.length = 0;
  mem.accounts.length = 0;
  net.calls.length = 0;
  net.tokenBodies.length = 0;
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

type Jar = Record<string, string>;
const absorb = (jar: Jar, r: any) => {
  for (const c of r.cookies ?? []) {
    if (c.value === '' || c.options?.maxAge === 0) delete jar[c.name];
    else jar[c.name] = c.value;
  }
};

async function loadHandler() {
  const { AuthHandler } = require('../../node_modules/next-auth/core');
  const { authOptions } = require('../../lib/auth/authOptions');
  const call = (req: Record<string, unknown>) => AuthHandler({ req: { query: {}, headers: { host: 'localhost:3000' }, ...req }, options: { ...authOptions } });
  return { call };
}

/** Runs sign-in start + Google callback. Returns the callback result and the cookie jar afterwards. */
async function googleSignIn(profile: Record<string, unknown>, opts: { jar?: Jar; tamperState?: boolean } = {}) {
  const { call } = await loadHandler();
  net.profile = profile;
  const jar: Jar = { ...(opts.jar ?? {}) };
  const csrf: any = await call({ method: 'GET', action: 'csrf', cookies: { ...jar } });
  absorb(jar, csrf);
  const start: any = await call({
    method: 'POST',
    action: 'signin',
    providerId: 'google',
    body: { csrfToken: csrf.body.csrfToken, callbackUrl: 'http://localhost:3000/dashboard' },
    cookies: { ...jar },
  });
  absorb(jar, start);
  const url = new URL(start.redirect);
  const state = url.searchParams.get('state')!;
  const cb: any = await call({
    method: 'GET',
    action: 'callback',
    providerId: 'google',
    query: { code: 'mock-auth-code', state: opts.tamperState ? state + 'x' : state, scope: 'openid email profile' },
    cookies: { ...jar },
  });
  absorb(jar, cb);
  return { start, startUrl: url, cb, jar, call };
}

async function readSession(call: any, jar: Jar) {
  const r: any = await call({ method: 'GET', action: 'session', cookies: { ...jar } });
  return r.body;
}

const googleProfile = (sub: string, email: string, name = 'Google Person') => ({ sub, email, email_verified: true, name, picture: 'https://lh3.example.test/p.png' });

describe('mocked Google sign-in: start', () => {
  it('the Google provider is offered when the flag and both Google variables are set', async () => {
    const { call } = await loadHandler();
    const r: any = await call({ method: 'GET', action: 'providers', cookies: {} });
    expect(Object.keys(r.body).sort()).toEqual(['credentials', 'google']);
  });

  it('redirects to accounts.google.com with PKCE and state, and sets the matching cookies', async () => {
    const { startUrl, jar } = await googleSignIn(googleProfile('g-start', 'start@example.test'));
    expect(startUrl.origin + startUrl.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(startUrl.searchParams.get('code_challenge_method')).toBe('S256');
    expect(startUrl.searchParams.get('code_challenge')).toBeTruthy();
    expect(startUrl.searchParams.get('state')).toBeTruthy();
    expect(startUrl.searchParams.get('client_id')).toBe(CLIENT_ID);
    expect(startUrl.searchParams.get('redirect_uri')).toBe('http://localhost:3000/api/auth/callback/google');
    expect(jar['next-auth.state']).toBeUndefined(); // cleared after the callback
  });

  it('the token exchange sends the PKCE code verifier', async () => {
    await googleSignIn(googleProfile('g-pkce', 'pkce@example.test'));
    const body = new URLSearchParams(net.tokenBodies[0]);
    expect(body.get('code')).toBe('mock-auth-code');
    expect(body.get('code_verifier')).toBeTruthy();
  });
});

describe('mocked Google callback: profile to user creation', () => {
  it('a new Google user gets a user row and a linked Google account, and lands on the callback URL', async () => {
    const { cb } = await googleSignIn(googleProfile('g-new', 'new@example.test', 'New Person'));
    expect(cb.redirect).toBe('http://localhost:3000/dashboard');
    expect(mem.users).toHaveLength(1);
    expect(mem.users[0]).toMatchObject({ email: 'new@example.test', name: 'New Person', image: 'https://lh3.example.test/p.png', password: null });
    expect(mem.users[0].subscriptionTier).toBe('FREE');
    expect(mem.accounts).toHaveLength(1);
    expect(mem.accounts[0]).toMatchObject({ provider: 'google', providerAccountId: 'g-new', userId: mem.users[0].id, type: 'oauth' });
  });

  it('the session cookie holds the new user id, email, name and the FREE plan from the database', async () => {
    const { jar, call } = await googleSignIn(googleProfile('g-sess', 'sess@example.test', 'Sess Person'));
    expect(jar['next-auth.session-token']).toBeTruthy();
    const session = await readSession(call, jar);
    expect(session.user).toMatchObject({
      id: mem.users[0].id,
      email: 'sess@example.test',
      name: 'Sess Person',
      subscriptionTier: 'FREE',
      subscriptionStatus: 'inactive',
      stripeCustomerId: null,
    });
  });

  it('signing in with Google again reuses the same user (no duplicate row or link)', async () => {
    await googleSignIn(googleProfile('g-again', 'again@example.test'));
    const id = mem.users[0].id;
    const { cb, jar, call } = await googleSignIn(googleProfile('g-again', 'again@example.test'));
    expect(cb.redirect).toBe('http://localhost:3000/dashboard');
    expect(mem.users).toHaveLength(1);
    expect(mem.accounts).toHaveLength(1);
    expect((await readSession(call, jar)).user.id).toBe(id);
  });

  it('a returning Google user whose plan was upgraded in the database gets that plan in the session', async () => {
    await googleSignIn(googleProfile('g-paid', 'paid@example.test'));
    Object.assign(mem.users[0], { subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_paid' });
    const { jar, call } = await googleSignIn(googleProfile('g-paid', 'paid@example.test'));
    expect((await readSession(call, jar)).user).toMatchObject({ subscriptionTier: 'PROFESSIONAL', subscriptionStatus: 'active', stripeCustomerId: 'cus_paid' });
  });
});

describe('mocked Google callback: existing email account linking behaviour', () => {
  it('does NOT link Google into an existing password account with the same email (OAuthAccountNotLinked)', async () => {
    await mockDb.user.create({ data: { email: 'pw@example.test', name: 'Password Person', password: 'hashed' } });
    const { cb, jar, call } = await googleSignIn(googleProfile('g-pw', 'pw@example.test'));
    // NextAuth sends callback errors to /api/auth/error first; that route then forwards the user on.
    expect(cb.redirect).toBe('http://localhost:3000/api/auth/error?error=OAuthAccountNotLinked');
    const fwd: any = await call({ method: 'GET', action: 'error', error: 'OAuthAccountNotLinked', query: { error: 'OAuthAccountNotLinked' }, cookies: { ...jar } });
    // OAuthAccountNotLinked is one of the errors NextAuth sends to the sign-in page, which is /auth/login here.
    expect(fwd.redirect).toBe('http://localhost:3000/api/auth/signin?error=OAuthAccountNotLinked');
    const signin: any = await call({ method: 'GET', action: 'signin', error: 'OAuthAccountNotLinked', query: { error: 'OAuthAccountNotLinked' }, cookies: { ...jar } });
    expect(signin.redirect).toMatch(/^\/auth\/login\?/);
    expect(signin.redirect).toContain('error=OAuthAccountNotLinked');
    expect(fwd.redirect).toContain('error=OAuthAccountNotLinked');
    expect(mem.users).toHaveLength(1);
    expect(mem.accounts).toHaveLength(0);
    expect(jar['next-auth.session-token']).toBeUndefined();
    expect(await readSession(call, jar)).toEqual({});
  });

  it('a different Google account with a new email creates its own separate user', async () => {
    await googleSignIn(googleProfile('g-a', 'a@example.test'));
    await googleSignIn(googleProfile('g-b', 'b@example.test'));
    expect(mem.users.map((u) => u.email).sort()).toEqual(['a@example.test', 'b@example.test']);
    expect(mem.accounts).toHaveLength(2);
  });

  it('a tampered state is refused and creates no user', async () => {
    const { cb } = await googleSignIn(googleProfile('g-state', 'state@example.test'), { tamperState: true });
    expect(cb.redirect).toMatch(/\/api\/auth\/error\?error=/);
    expect(mem.users).toHaveLength(0);
    expect(mem.accounts).toHaveLength(0);
  });
});

describe('mocked Google: no network', () => {
  it('only the mocked Google endpoints were contacted', async () => {
    await googleSignIn(googleProfile('g-net', 'net@example.test'));
    expect(net.calls.length).toBeGreaterThan(0);
    for (const c of net.calls) expect(c).toMatch(/^https:\/\/(accounts\.google\.com|oauth2\.googleapis\.com|www\.googleapis\.com)\//);
  });
});
