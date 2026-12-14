import type { Consent } from '@/lib/consent';

/**
 * Where ads must never appear: legal pages, sign-in and account pages, checkout and subscription screens, API.
 * Calculators and guides are allowed, and slots go below the content, never inside a form or result.
 */
const AD_FREE_PREFIXES = [
  '/privacy',
  '/terms',
  '/cookies',
  '/disclaimer',
  '/auth',
  '/dashboard',
  '/checkout',
  '/subscribe',
  '/subscription',
  '/pricing',
  '/api',
];

export function isAdFreePath(pathname: string | null | undefined): boolean {
  const p = (pathname ?? '').split('?')[0].split('#')[0];
  return AD_FREE_PREFIXES.some((prefix) => p === prefix || p.startsWith(`${prefix}/`));
}

/** Paid subscribers (PREMIUM or PROFESSIONAL with an active subscription) never see ads. */
export function isPaidSubscriber(tier?: string | null, status?: string | null): boolean {
  const t = (tier ?? '').toUpperCase();
  return (t === 'PREMIUM' || t === 'PROFESSIONAL') && status === 'active';
}

/** The one rule for loading an ad slot: ads configured, slot id set, explicit accept, allowed page, not a paid user. */
export function shouldLoadAds(opts: {
  configured: boolean;
  hasSlot: boolean;
  consent: Consent | null;
  pathname?: string | null;
  paid?: boolean;
}): boolean {
  return opts.configured && opts.hasSlot && opts.consent === 'granted' && !opts.paid && !isAdFreePath(opts.pathname);
}
