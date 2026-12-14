'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { accountsEnabled, publicAccountsEnv } from '@/lib/accounts';
import { canSaveCalculations, type SaveType } from '@/lib/billing/limits';

type Props = {
  type: SaveType;
  defaultName: string;
  /** The inputs and result to store (a plain JSON object). */
  data: Record<string, unknown>;
  env?: Record<string, string | undefined>;
};

type Notice = { kind: 'ok' | 'error'; text: string } | null;

function SaveCalculationInner({ type, defaultName, data }: Omit<Props, 'env'>) {
  const { data: session, status } = useSession();
  const [name, setName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  if (status === 'loading') return null;

  if (!session?.user) {
    return (
      <p className="text-sm text-ink-muted">
        <Link href="/auth/login" className="underline underline-offset-2">
          Sign in
        </Link>{' '}
        to save this calculation.
      </p>
    );
  }

  // Same rule the server applies: FREE, or a subscription that is not active, cannot save.
  if (!canSaveCalculations(session.user.subscriptionTier, session.user.subscriptionStatus)) {
    return <p className="text-sm text-ink-muted">Saving calculations is included in the paid plans. Paid checkout is not available yet.</p>;
  }

  async function save() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/calculations/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, type, data }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) setNotice({ kind: 'ok', text: 'Saved.' });
      else if (res.status === 401) setNotice({ kind: 'error', text: 'Please sign in again.' });
      else if (res.status < 500 && body.error) setNotice({ kind: 'error', text: body.error });
      else setNotice({ kind: 'error', text: 'Could not save. Please try again in a moment.' });
    } catch {
      setNotice({ kind: 'error', text: 'Could not save. Please try again in a moment.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 text-sm" data-testid="save-calculation">
      <label className="block">
        <span className="text-ink-muted">Name</span>
        <input
          type="text"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block w-full rounded border border-line bg-white px-3 py-2"
        />
      </label>
      <button type="button" className="btn-primary min-h-[44px]" disabled={busy || name.trim() === ''} onClick={save}>
        {busy ? 'Saving…' : 'Save this calculation'}
      </button>
      {notice && (
        <p role={notice.kind === 'error' ? 'alert' : 'status'} className={notice.kind === 'error' ? 'text-ink' : 'text-ink-muted'}>
          {notice.text}{' '}
          {notice.kind === 'ok' && (
            <Link href="/dashboard/calculations" className="underline underline-offset-2">
              View saved calculations
            </Link>
          )}
        </p>
      )}
    </div>
  );
}

/** Save button for a calculator result. Renders nothing unless NEXT_PUBLIC_ACCOUNTS_ENABLED=true (lib/accounts). */
export function SaveCalculationButton({ env, ...rest }: Props) {
  if (!accountsEnabled(env ?? publicAccountsEnv())) return null;
  return <SaveCalculationInner {...rest} />;
}
