'use client';

import { adsConfig, publicAdsEnv } from '@/lib/ads';
import { clearConsent } from '@/lib/consent';

/** Footer link that reopens the cookie choice. Shown only when there is a choice to make (ads enabled). */
export function CookieSettingsLink({ env }: { env?: Record<string, string | undefined> }) {
  if (adsConfig(env ?? publicAdsEnv()) === null) return null;
  return (
    <li>
      <button type="button" className="text-left hover:text-brand-700" onClick={clearConsent}>
        Cookie settings
      </button>
    </li>
  );
}
