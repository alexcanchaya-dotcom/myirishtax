/**
 * Accounts feature flag. OFF by default.
 *
 * With NEXT_PUBLIC_ACCOUNTS_ENABLED unset (or anything except "true") the site looks and behaves exactly as it did
 * after the sign-in entry points were hidden (PR #90): no Sign in / Create account links, no account menu, and
 * /dashboard/calculations is a 404. Turn it on only after a hosted database, NEXTAUTH_URL / NEXTAUTH_SECRET and a
 * working sign-in method exist (see docs/pro-build-plan.md on the docs/pro-build-plan branch).
 */
type Env = Record<string, string | undefined>;

export function accountsEnabled(env: Env): boolean {
  return (env.NEXT_PUBLIC_ACCOUNTS_ENABLED ?? '').trim() === 'true';
}

/** Next.js only inlines NEXT_PUBLIC_* vars when referenced literally, so read it here. */
export function publicAccountsEnv(): Env {
  return { NEXT_PUBLIC_ACCOUNTS_ENABLED: process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED };
}
