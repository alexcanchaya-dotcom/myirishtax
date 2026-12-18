'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { adsConfig, publicAdsEnv } from '@/lib/ads';
import { readConsent, subscribeConsent, writeConsent } from '@/lib/consent';
import { ga4MeasurementId, publicGaEnv } from '@/lib/ga4';

/**
 * Shows only when ads are enabled (lib/ads) or Google Analytics 4 is configured (lib/ga4), and no choice has
 * been made. With both off it renders nothing.
 */
export function ConsentBanner({ env }: { env?: Record<string, string | undefined> }) {
  const adsOn = adsConfig(env ?? publicAdsEnv()) !== null;
  const gaOn = ga4MeasurementId(env ?? publicGaEnv()) !== null;
  const enabled = adsOn || gaOn;
  // Server snapshot 'unset-ssr' keeps the banner out of the static HTML; it appears after hydration if no choice.
  const choice = useSyncExternalStore(subscribeConsent, () => readConsent() ?? 'unset', () => 'unset-ssr');
  if (!enabled || choice !== 'unset') return null;
  const choose = (v: 'granted' | 'denied') => writeConsent(v);
  return (
    <div role="dialog" aria-live="polite" aria-label="Cookie choice" data-testid="consent-banner"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white p-4 text-sm text-ink shadow-lg">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {gaOn ? (
            <>
              {adsOn
                ? 'We’d like to use optional Google Analytics 4 and show ads from Google, which use cookies, only if you accept.'
                : 'We’d like to use optional Google Analytics 4, which uses cookies, only if you accept.'}{' '}
              The calculators work the same either way, and you can change your choice any time from Cookie settings
              in the footer.{' '}
            </>
          ) : (
            <>We&apos;d like to show ads from Google, which use cookies. The calculators work the same either way.{' '}</>
          )}
          <Link href="/cookies" className="underline underline-offset-2">Cookies</Link>
        </p>
        <div className="flex gap-2">
          {gaOn ? (
            <>
              {/* Equal prominence, same labels as draft PR #118's banner. */}
              <button type="button" className="btn-primary min-h-[44px] flex-1 sm:flex-none" onClick={() => choose('denied')}>
                Reject non-essential
              </button>
              <button type="button" className="btn-primary min-h-[44px] flex-1 sm:flex-none" onClick={() => choose('granted')}>
                Accept
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn-quiet min-h-[44px]" onClick={() => choose('denied')}>No thanks</button>
              <button type="button" className="btn-primary min-h-[44px]" onClick={() => choose('granted')}>Accept ads cookies</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
