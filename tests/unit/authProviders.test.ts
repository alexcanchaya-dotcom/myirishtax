/** @jest-environment node */
jest.mock('@prisma/client', () => ({ PrismaClient: function () { return { user: { findUnique: jest.fn() } }; } }));
jest.mock('@next-auth/prisma-adapter', () => ({ PrismaAdapter: () => ({}) }));

import fs from 'fs';
import path from 'path';
import { buildProviders } from '../../lib/auth/authOptions';
import { googleCredentials, googleMissing } from '../../lib/auth/providers';

const ids = (env: Record<string, string | undefined>) => buildProviders(env).map((p) => p.id);
const ON = { NEXT_PUBLIC_ACCOUNTS_ENABLED: 'true', GOOGLE_CLIENT_ID: 'test-client-id-123456', GOOGLE_CLIENT_SECRET: 'test-secret-abcdef' };
const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('Google sign-in is off unless the flag and both env vars are set', () => {
  it('only the existing credentials method with nothing set', () => {
    expect(ids({})).toEqual(['credentials']);
    expect(googleCredentials({})).toBeNull();
    expect(googleMissing({})).toEqual(['NEXT_PUBLIC_ACCOUNTS_ENABLED', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']);
  });
  it('not with the flag off, even if the Google variables are set', () => {
    expect(ids({ ...ON, NEXT_PUBLIC_ACCOUNTS_ENABLED: undefined })).toEqual(['credentials']);
    expect(ids({ ...ON, NEXT_PUBLIC_ACCOUNTS_ENABLED: 'false' })).toEqual(['credentials']);
  });
  it('not with only one of the two variables, or placeholders', () => {
    expect(ids({ ...ON, GOOGLE_CLIENT_SECRET: undefined })).toEqual(['credentials']);
    expect(ids({ ...ON, GOOGLE_CLIENT_ID: '' })).toEqual(['credentials']);
    for (const bad of ['...', 'placeholder-value', 'your-client-id', '<client id>', 'short']) {
      expect(googleCredentials({ ...ON, GOOGLE_CLIENT_ID: bad })).toBeNull();
    }
    expect(googleMissing({ ...ON, GOOGLE_CLIENT_ID: 'x' })).toEqual(['GOOGLE_CLIENT_ID']);
  });
  it('added when the flag and both variables are set', () => {
    expect(ids(ON)).toEqual(['credentials', 'google']);
    expect(googleCredentials(ON)).toEqual({ clientId: ON.GOOGLE_CLIENT_ID, clientSecret: ON.GOOGLE_CLIENT_SECRET });
  });
  it('the real process env has no Google provider (nothing is set in tests)', () => {
    expect(googleCredentials(process.env)).toBeNull();
  });
  it('only env var names appear in the source: no client id or secret literal', () => {
    for (const f of ['lib/auth/providers.ts', 'lib/auth/authOptions.ts', '.env.example']) {
      expect(read(f)).not.toMatch(/\d{6,}-[a-z0-9]{20,}\.apps\.googleusercontent\.com|GOCSPX-[A-Za-z0-9_-]+/);
    }
  });
});
