'use client';

import { useEffect } from 'react';
import { adsConfig, publicAdsEnv } from '@/lib/ads';
import { readConsent, subscribeConsent } from '@/lib/consent';
import { ensureConsentModeDefault, updateConsentMode, type ConsentModeWindow } from '@/lib/consentMode';

/**
 * Keeps Google Consent Mode v2 in step with the visitor's choice: default denied, granted on accept, denied again
 * on reject or when they reopen the choice. Renders nothing, adds no script, and does nothing when ads are off.
 */
export function ConsentMode({ env }: { env?: Record<string, string | undefined> }) {
  const enabled = adsConfig(env ?? publicAdsEnv()) !== null;
  useEffect(() => {
    if (!enabled) return;
    const w = window as unknown as ConsentModeWindow;
    ensureConsentModeDefault(w);
    const sync = () => updateConsentMode(w, readConsent());
    sync();
    return subscribeConsent(sync);
  }, [enabled]);
  return null;
}
