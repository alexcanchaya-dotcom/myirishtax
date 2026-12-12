/**
 * Google Analytics 4, OFF by default. Returns null unless NEXT_PUBLIC_GA_MEASUREMENT_ID is a real-looking
 * "G-..." measurement id. No id is invented here. Even when configured, gtag.js is only loaded after the
 * visitor explicitly accepts in the cookie consent banner (lib/consent, key "mit-ads-consent").
 *
 * Google Consent Mode v2: everything starts DENIED (analytics_storage: 'denied'). The helpers below use the same
 * dataLayer, gtag function shape and "__mitConsentModeDefault" once-only flag as lib/consentMode.ts on draft
 * PR #118, so both can share one default. Because #118 keeps analytics_storage 'denied' on every update (it was
 * written before GA4 existed), gtag is wrapped so that, while GA4 is configured, analytics_storage follows the
 * stored choice: 'granted' only after an explicit accept. Ad signals are never changed by this wrapper.
 */
import { readConsent, type Consent } from '@/lib/consent';

type Env = Record<string, string | undefined>;
type ConsentSignal = 'granted' | 'denied';

export const GA4_SCRIPT_ID = 'ga4-gtag-js';

export function ga4MeasurementId(env: Env): string | null {
  const id = (env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '').trim();
  if (!/^G-[A-Z0-9]+$/i.test(id)) return null;
  return id;
}

/** Next.js only inlines NEXT_PUBLIC_* vars when referenced literally, so read it here. */
export function publicGaEnv(): Env {
  return { NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID };
}

export function ga4ScriptSrc(id: string): string {
  return `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
}

/** The one rule for loading GA4: a valid measurement id AND an explicit accept. */
export function shouldLoadGa4(id: string | null, consent: Consent | null): boolean {
  return Boolean(id) && consent === 'granted';
}

export type Ga4Window = {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __mitConsentModeDefault?: boolean;
  __mitGa4Wrapped?: boolean;
  [key: `ga-disable-${string}`]: boolean | undefined;
};

function ensureGtag(w: Ga4Window) {
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    // Google's snippet pushes the `arguments` object, not an array.
    w.gtag = function gtag() {
      (w.dataLayer as unknown[]).push(arguments);
    };
  }
  return w.gtag;
}

function analyticsSignal(): ConsentSignal {
  return readConsent() === 'granted' ? 'granted' : 'denied';
}

/**
 * Wraps window.gtag once so consent "update" commands keep analytics_storage in step with the stored choice,
 * whichever component (this one or #118's ConsentMode) sends them. Default commands stay denied.
 */
export function wrapGtagForGa4(w: Ga4Window) {
  const inner = ensureGtag(w);
  if (w.__mitGa4Wrapped) return inner;
  w.__mitGa4Wrapped = true;
  const wrapped = function gtag(...args: unknown[]) {
    if (args[0] === 'consent' && args[1] === 'update' && args[2] && typeof args[2] === 'object') {
      args = [args[0], args[1], { ...(args[2] as object), analytics_storage: analyticsSignal() }, ...args.slice(3)];
    }
    return inner(...args);
  };
  w.gtag = wrapped;
  return wrapped;
}

/** Pushes the Consent Mode v2 "default: denied" command once, before gtag.js can run. Safe to call repeatedly. */
export function ensureGa4ConsentDefault(w: Ga4Window) {
  const gtag = wrapGtagForGa4(w);
  if (w.__mitConsentModeDefault) return;
  w.__mitConsentModeDefault = true;
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    wait_for_update: 500,
  });
}

/**
 * Applies the visitor's current choice. analytics_storage is granted only after an explicit accept.
 * Ad signals are only touched when ads are configured too; ad personalisation stays denied without ad consent.
 */
export function syncGa4Consent(w: Ga4Window, choice: Consent | null, adsConfigured: boolean) {
  const gtag = wrapGtagForGa4(w);
  const granted = choice === 'granted';
  const update: Record<string, ConsentSignal> = { analytics_storage: granted ? 'granted' : 'denied' };
  if (adsConfigured) {
    update.ad_storage = granted ? 'granted' : 'denied';
    update.ad_user_data = granted ? 'granted' : 'denied';
    update.ad_personalization = granted ? 'granted' : 'denied';
  } else if (!granted) {
    update.ad_storage = 'denied';
    update.ad_user_data = 'denied';
    update.ad_personalization = 'denied';
  }
  gtag('consent', 'update', update);
}

/** Loads gtag.js once and configures GA4 with anonymize_ip and no ad personalisation unless ads are consented. */
export function activateGa4(w: Ga4Window, doc: Document, id: string, adsConsented: boolean) {
  const gtag = wrapGtagForGa4(w);
  w[`ga-disable-${id}`] = false;
  if (!doc.getElementById(GA4_SCRIPT_ID)) {
    gtag('js', new Date());
    gtag('config', id, {
      anonymize_ip: true,
      allow_google_signals: adsConsented,
      allow_ad_personalization_signals: adsConsented,
    });
    const s = doc.createElement('script');
    s.id = GA4_SCRIPT_ID;
    s.async = true;
    s.src = ga4ScriptSrc(id);
    doc.head.appendChild(s);
  }
}

/** Stops GA4 after a reject or a withdrawn choice: Consent Mode denied, Google's disable flag, GA cookies removed. */
export function deactivateGa4(w: Ga4Window, doc: Document, id: string, adsConfigured: boolean) {
  syncGa4Consent(w, 'denied', adsConfigured);
  w[`ga-disable-${id}`] = true;
  const host = doc.location?.hostname ?? '';
  const domains = ['', host, host ? `.${host}` : '', host ? `.${host.replace(/^www\./, '')}` : ''];
  for (const c of doc.cookie.split(';')) {
    const name = c.split('=')[0].trim();
    if (!/^_ga/.test(name)) continue;
    for (const d of new Set(domains)) {
      doc.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
    }
  }
}
