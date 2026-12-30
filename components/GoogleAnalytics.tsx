'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { adsConfig, publicAdsEnv } from '@/lib/ads';
import { readConsent, subscribeConsent } from '@/lib/consent';
import {
  activateGa4,
  deactivateGa4,
  ensureGa4ConsentDefault,
  ga4MeasurementId,
  publicGaEnv,
  shouldLoadGa4,
  syncGa4Consent,
  type Ga4Window,
} from '@/lib/ga4';

/**
 * Google Analytics 4 loader. With NEXT_PUBLIC_GA_MEASUREMENT_ID unset or invalid it renders nothing, runs no
 * effect, adds no script and makes no request. When configured, it sets Consent Mode v2 defaults (all denied,
 * no network) and loads gtag.js only after the visitor accepts in the consent banner. Rejecting, or reopening
 * the choice, turns it off again.
 */
export function GoogleAnalytics({ env }: { env?: Record<string, string | undefined> }) {
  const id = ga4MeasurementId(env ?? publicGaEnv());
  const adsConfigured = adsConfig(env ?? publicAdsEnv()) !== null;
  const consent = useSyncExternalStore(subscribeConsent, () => readConsent(), () => null);
  useEffect(() => {
    if (!id) return;
    const w = window as unknown as Ga4Window;
    ensureGa4ConsentDefault(w);
    if (shouldLoadGa4(id, consent)) {
      syncGa4Consent(w, 'granted', adsConfigured);
      activateGa4(w, document, id, adsConfigured && consent === 'granted');
    } else if (consent === 'denied' || document.getElementById('ga4-gtag-js')) {
      deactivateGa4(w, document, id, adsConfigured);
    }
  }, [id, consent, adsConfigured]);
  return null;
}
