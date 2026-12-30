import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let mockSession: { data: unknown; status: string } = { data: null, status: 'unauthenticated' };
jest.mock('next-auth/react', () => ({
  useSession: () => mockSession,
  signOut: jest.fn(),
}));
jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/',
}));

import { accountsEnabled } from '../../lib/accounts';
import { FooterAccountLinks } from '../../components/auth/FooterAccountLinks';
import { UserNav } from '../../components/auth/UserNav';
import SavedCalculationsPage from '../../app/dashboard/calculations/page';

const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
const ON = { NEXT_PUBLIC_ACCOUNTS_ENABLED: 'true' };
const SIGNED_IN = { data: { user: { name: 'Test User', email: 't@example.com', subscriptionTier: 'FREE' } }, status: 'authenticated' };

beforeEach(() => {
  mockSession = { data: null, status: 'unauthenticated' };
  delete process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED;
});

describe('accounts flag is OFF by default', () => {
  it('is on only for the exact value "true"', () => {
    expect(accountsEnabled({})).toBe(false);
    for (const v of ['', 'false', '1', 'TRUE', 'yes', 'on']) {
      expect(accountsEnabled({ NEXT_PUBLIC_ACCOUNTS_ENABLED: v })).toBe(false);
    }
    expect(accountsEnabled(ON)).toBe(true);
    expect(accountsEnabled({ NEXT_PUBLIC_ACCOUNTS_ENABLED: ' true ' })).toBe(true);
  });

  it('footer links and the account menu render nothing when off (signed out or signed in)', () => {
    for (const session of [{ data: null, status: 'unauthenticated' }, SIGNED_IN]) {
      mockSession = session;
      expect(renderToStaticMarkup(React.createElement(FooterAccountLinks, { env: {} }))).toBe('');
      expect(renderToStaticMarkup(React.createElement(UserNav, { env: {}, signedOutLinks: false }))).toBe('');
      expect(renderToStaticMarkup(React.createElement(UserNav, { env: {} }))).toBe('');
    }
    // Same with the real process env (nothing set in tests).
    expect(renderToStaticMarkup(React.createElement(FooterAccountLinks))).toBe('');
    expect(renderToStaticMarkup(React.createElement(UserNav))).toBe('');
  });

  it('/dashboard/calculations is a 404 when off', () => {
    expect(() => SavedCalculationsPage()).toThrow('NEXT_NOT_FOUND');
  });

  it('.env.example documents the flag as commented out (off)', () => {
    const env = read('.env.example');
    expect(env).toContain('# NEXT_PUBLIC_ACCOUNTS_ENABLED="true"');
    expect(env).not.toMatch(/^NEXT_PUBLIC_ACCOUNTS_ENABLED=/m);
  });
});

describe('with the flag on (preview use only)', () => {
  it('signed-out footer shows Sign in and Create account; signed-in footer shows nothing', () => {
    const html = renderToStaticMarkup(React.createElement(FooterAccountLinks, { env: ON }));
    expect(html).toContain('href="/auth/login"');
    expect(html).toContain('href="/auth/signup"');
    mockSession = SIGNED_IN;
    expect(renderToStaticMarkup(React.createElement(FooterAccountLinks, { env: ON }))).toBe('');
  });

  it('header menu shows only for a signed-in user (signedOutLinks=false)', () => {
    expect(renderToStaticMarkup(React.createElement(UserNav, { env: ON, signedOutLinks: false }))).toBe('');
    mockSession = SIGNED_IN;
    const html = renderToStaticMarkup(React.createElement(UserNav, { env: ON, signedOutLinks: false }));
    expect(html).toContain('FREE');
  });

  it('saved calculations page renders when the flag is on', () => {
    process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED = 'true';
    expect(() => SavedCalculationsPage()).not.toThrow();
  });
});

describe('wiring and names', () => {
  it('layout and header mount the flag-gated components; no direct /auth links outside components/auth', () => {
    expect(read('app/layout.tsx')).toContain('<FooterAccountLinks />');
    const nav = read('components/NavBar.tsx');
    expect(nav.match(/<UserNav signedOutLinks=\{false\} \/>/g)).toHaveLength(2);
    for (const f of ['app/layout.tsx', 'components/NavBar.tsx']) {
      expect(read(f)).not.toMatch(/href=["'{`]*\/(auth|dashboard)/);
    }
  });
  it('0 personal name or reviewer-claim hits in files this change touches', () => {
    const re = new RegExp(['ale' + 'ksander', 'can' + 'chaya', 'mc' + 'allen', '\\bale' + 'ks\\b', '\\bAC' + 'CA\\b', 'acco' + 'untant'].join('|'), 'i');
    for (const f of [
      'lib/accounts.ts',
      'components/auth/FooterAccountLinks.tsx',
      'components/auth/UserNav.tsx',
      'components/NavBar.tsx',
      'app/layout.tsx',
      'app/dashboard/calculations/page.tsx',
      'app/dashboard/calculations/SavedCalculationsClient.tsx',
      '.env.example',
    ]) {
      expect([f, re.test(read(f))]).toEqual([f, false]);
    }
  });
});
