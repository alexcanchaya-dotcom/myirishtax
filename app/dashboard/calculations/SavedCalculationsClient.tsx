'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

type Row = { id: string; name: string; type: string; createdAt: string };

/** Imported CGT trades are shown on /portfolio, not here. */
const HIDDEN_TYPES = new Set(['INVESTMENT_IMPORT']);

export function SavedCalculationsClient() {
  const { status } = useSession();
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/calculations/save');
      if (res.status === 401) {
        router.push('/auth/login');
        return;
      }
      if (!res.ok) throw new Error('failed');
      const data = (await res.json()) as { calculations?: Row[] };
      setRows((data.calculations ?? []).filter((r) => !HIDDEN_TYPES.has(r.type)));
      setError(null);
    } catch {
      setError('Could not load your saved calculations. Please try again in a moment.');
    }
  }, [router]);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/login');
    if (status === 'authenticated') void load();
  }, [status, router, load]);

  async function remove(id: string) {
    const res = await fetch(`/api/calculations/${id}`, { method: 'DELETE' });
    if (res.ok) setRows((prev) => (prev ?? []).filter((r) => r.id !== id));
    else setError('Could not delete that calculation. Please try again.');
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-2xl text-ink">Saved calculations</h1>
      <p className="mt-1 text-sm text-ink-muted">
        <Link href="/dashboard" className="underline underline-offset-2">
          Back to dashboard
        </Link>
      </p>
      {error && (
        <p role="alert" className="mt-6 rounded border border-line bg-white p-3 text-sm text-ink">
          {error}
        </p>
      )}
      {!error && rows === null && <p className="mt-6 text-sm text-ink-muted">Loading…</p>}
      {rows !== null && rows.length === 0 && !error && (
        <p className="mt-6 text-sm text-ink-muted">No saved calculations yet.</p>
      )}
      {rows !== null && rows.length > 0 && (
        <ul className="mt-6 divide-y divide-line rounded border border-line bg-white">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 p-4 text-sm">
              <div>
                <p className="font-medium text-ink">{r.name}</p>
                <p className="text-xs text-ink-muted">
                  {r.type} · {new Date(r.createdAt).toLocaleDateString('en-IE')}
                </p>
              </div>
              <button type="button" className="btn-quiet min-h-[44px]" onClick={() => remove(r.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
