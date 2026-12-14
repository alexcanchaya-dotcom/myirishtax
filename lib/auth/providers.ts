/**
 * Which next-auth sign-in methods are switched on. Pure functions of the environment so they can be tested.
 *
 * Google sign-in is OFF unless ALL of these hold:
 *   NEXT_PUBLIC_ACCOUNTS_ENABLED=true   (the accounts flag, lib/accounts.ts)
 *   GOOGLE_CLIENT_ID                    set to the OAuth client id from the Google Cloud console
 *   GOOGLE_CLIENT_SECRET                set to its secret
 * Placeholder-looking values (empty, containing "...", "placeholder" or "your-") count as not set. No id or secret
 * is ever written in the code; only these variable names are.
 */
import { accountsEnabled } from '@/lib/accounts';

type Env = Record<string, string | undefined>;

const real = (v: string | undefined): string | null => {
  const t = (v ?? '').trim();
  return t.length >= 8 && !/\.\.\.|placeholder|your-|<.*>/i.test(t) ? t : null;
};

export function googleCredentials(env: Env): { clientId: string; clientSecret: string } | null {
  if (!accountsEnabled(env)) return null;
  const clientId = real(env.GOOGLE_CLIENT_ID);
  const clientSecret = real(env.GOOGLE_CLIENT_SECRET);
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** Names (never values) of the variables still missing for Google sign-in, for logs and docs. */
export function googleMissing(env: Env): string[] {
  const missing: string[] = [];
  if (!accountsEnabled(env)) missing.push('NEXT_PUBLIC_ACCOUNTS_ENABLED');
  if (!real(env.GOOGLE_CLIENT_ID)) missing.push('GOOGLE_CLIENT_ID');
  if (!real(env.GOOGLE_CLIENT_SECRET)) missing.push('GOOGLE_CLIENT_SECRET');
  return missing;
}
