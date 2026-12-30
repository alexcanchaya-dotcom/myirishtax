'use client';

import { adsConfig, publicAdsEnv } from '@/lib/ads';
import { CONSENT_EVENT, CONSENT_KEY } from '@/lib/consent';
import { ga4MeasurementId, publicGaEnv } from '@/lib/ga4';

/**
 * Footer "Cookie settings" for when GA4 is on but ads are off, so visitors can change or withdraw their choice.
 * Hidden when ads are on: draft PR #118 adds its own footer Cookie settings link in that case.
 */
export function Ga4CookieSettingsLink({ env }: { env?: Record<string, string | undefined> }) {
  const e = env ?? { ...publicAdsEnv(), ...publicGaEnv() };
  if (ga4MeasurementId(e) === null || adsConfig(e) !== null) return null;
  const reopen = () => {
    try {
      window.localStorage.removeItem(CONSENT_KEY);
    } catch {
      /* private mode: nothing stored */
    }
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
  };
  return (
    <li>
      <button type="button" className="text-left hover:text-brand-700" onClick={reopen}>
        Cookie settings
      </button>
    </li>
  );
}
