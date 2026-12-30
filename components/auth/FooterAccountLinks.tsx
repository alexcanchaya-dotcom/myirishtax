'use client';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { accountsEnabled, publicAccountsEnv } from '@/lib/accounts';

function FooterAccountLinksInner() {
  const { status } = useSession();
  if (status === 'authenticated') return null;
  return (
    <p className="mt-6 text-xs text-ink-muted">
      Saving estimates is optional:{' '}
      <Link href="/auth/login" className="underline decoration-line underline-offset-2 hover:text-ink">
        Sign in
      </Link>{' '}
      ·{' '}
      <Link href="/auth/signup" className="underline decoration-line underline-offset-2 hover:text-ink">
        Create account
      </Link>
    </p>
  );
}

/**
 * Small Sign in / Create account links in the footer. Renders nothing unless NEXT_PUBLIC_ACCOUNTS_ENABLED=true
 * (lib/accounts), so the site is unchanged while accounts are off.
 */
export function FooterAccountLinks({ env }: { env?: Record<string, string | undefined> }) {
  if (!accountsEnabled(env ?? publicAccountsEnv())) return null;
  return <FooterAccountLinksInner />;
}
