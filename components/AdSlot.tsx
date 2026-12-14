'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { adsConfig, publicAdsEnv, type AdSlotName } from '@/lib/ads';
import { shouldLoadAds } from '@/lib/adPolicy';
import { readConsent, subscribeConsent } from '@/lib/consent';
import { ensureConsentModeDefault, updateConsentMode, type ConsentModeWindow } from '@/lib/consentMode';

/**
 * Ad slot. Renders NOTHING and loads no script unless ads are enabled, a client id and slot id exist, the
 * visitor accepted in the ConsentBanner, the page is not a legal, sign-in, account or checkout page, and the
 * visitor is not a paid subscriber. Consent Mode v2 (default denied, then granted) is set before the Google
 * script is added. Never place inside or above a calculator form or result.
 */
export function AdSlot({
  slot,
  env,
  paid = false,
}: {
  slot: AdSlotName;
  env?: Record<string, string | undefined>;
  /** True for a signed-in paid subscriber (see SiteAdvert). */
  paid?: boolean;
}) {
  const cfg = adsConfig(env ?? publicAdsEnv());
  const slotId = cfg?.slots[slot];
  const pathname = usePathname();
  const consent = useSyncExternalStore(subscribeConsent, () => readConsent(), () => null);
  const allowed = shouldLoadAds({ configured: Boolean(cfg), hasSlot: Boolean(slotId), consent, pathname, paid });
  // Consent Mode default denied is pushed first, then updated to granted; only then is the Google script added.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!allowed) {
      setReady(false);
      return;
    }
    const w = window as unknown as ConsentModeWindow;
    ensureConsentModeDefault(w);
    updateConsentMode(w, 'granted');
    setReady(true);
  }, [allowed]);
  useEffect(() => {
    if (!allowed || !ready) return;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* ignore */
    }
  }, [allowed, ready]);
  if (!cfg || !slotId || !allowed || !ready) return null;
  return (
    <div className="mx-auto my-8 w-full max-w-3xl px-4 sm:px-6" data-testid="ad-slot">
      <p className="mb-1 text-xs text-ink-muted">Advertisement</p>
      <Script
        id="adsbygoogle-js"
        strategy="afterInteractive"
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${cfg.clientId}`}
      />
      <ins className="adsbygoogle block" data-ad-client={cfg.clientId} data-ad-slot={slotId} data-ad-format="auto" data-full-width-responsive="true" />
    </div>
  );
}
