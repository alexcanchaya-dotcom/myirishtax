/**
 * Google Consent Mode v2. Everything starts DENIED; it becomes granted only after the visitor accepts in the
 * ConsentBanner, and goes back to denied if they reject or reopen the choice. No Google script is loaded here:
 * this only writes to window.dataLayer, which the AdSense script reads once it has been loaded after consent.
 * Analytics storage is always denied: the site uses cookieless Vercel Web Analytics and no Google Analytics.
 */
import type { Consent } from '@/lib/consent';

type ConsentSignal = 'granted' | 'denied';
export type ConsentModeParams = {
  ad_storage: ConsentSignal;
  ad_user_data: ConsentSignal;
  ad_personalization: ConsentSignal;
  analytics_storage: ConsentSignal;
};

export type ConsentModeWindow = {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __mitConsentModeDefault?: boolean;
};

export function consentModeParams(choice: Consent | null): ConsentModeParams {
  const ads: ConsentSignal = choice === 'granted' ? 'granted' : 'denied';
  return { ad_storage: ads, ad_user_data: ads, ad_personalization: ads, analytics_storage: 'denied' };
}

function ensureGtag(w: ConsentModeWindow) {
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    // Google's snippet pushes the `arguments` object, not an array.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      (w.dataLayer as unknown[]).push(arguments);
    };
  }
  return w.gtag;
}

/** Pushes the "default: denied" command once, before any Google script can run. Safe to call repeatedly. */
export function ensureConsentModeDefault(w: ConsentModeWindow) {
  const gtag = ensureGtag(w);
  if (w.__mitConsentModeDefault) return;
  w.__mitConsentModeDefault = true;
  gtag('consent', 'default', { ...consentModeParams(null), wait_for_update: 500 });
}

/** Pushes "update" with the visitor's current choice (granted only for an explicit accept). */
export function updateConsentMode(w: ConsentModeWindow, choice: Consent | null) {
  const gtag = ensureGtag(w);
  gtag('consent', 'update', consentModeParams(choice));
}
