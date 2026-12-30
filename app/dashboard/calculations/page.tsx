import { notFound } from 'next/navigation';
import { accountsEnabled, publicAccountsEnv } from '@/lib/accounts';
import { SavedCalculationsClient } from './SavedCalculationsClient';

export const metadata = {
  title: 'Saved calculations | MyIrishTax',
  robots: { index: false, follow: false },
};

/** The dashboard links here, but the page did not exist. It is a 404 unless NEXT_PUBLIC_ACCOUNTS_ENABLED=true. */
export default function SavedCalculationsPage() {
  if (!accountsEnabled(publicAccountsEnv())) notFound();
  return <SavedCalculationsClient />;
}
