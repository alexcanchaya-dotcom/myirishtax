import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GoogleAnalytics } from '../../components/GoogleAnalytics';
import { Ga4CookieSettingsLink } from '../../components/Ga4CookieSettingsLink';
import { ConsentBanner } from '../../components/ConsentBanner';
import { CONSENT_EVENT, CONSENT_KEY, writeConsent } from '../../lib/consent';
import {
  activateGa4,
  deactivateGa4,
  ensureGa4ConsentDefault,
  ga4MeasurementId,
  ga4ScriptSrc,
  shouldLoadGa4,
  syncGa4Consent,
  GA4_SCRIPT_ID,
  type Ga4Window,
} from '../../lib/ga4';

const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');

// Test fixtures only (not real measurement ids).
const VALID = 'G-TESTONLY1';
const ON = { NEXT_PUBLIC_GA_MEASUREMENT_ID: VALID };

type Cmd = unknown[];
const cmds = (w: Ga4Window): Cmd[] => (w.dataLayer ?? []).map((c) => Array.from(c as ArrayLike<unknown>));

function fakeDoc() {
  const scripts: { id: string; src: string; async: boolean }[] = [];
  const jar: Record<string, string> = {};
  const doc = {
    scripts,
    getElementById: (id: string) => scripts.find((s) => s.id === id) ?? null,
    createElement: () => ({ id: '', src: '', async: false }),
    head: { appendChild: (s: { id: string; src: string; async: boolean }) => void scripts.push(s) },
    location: { hostname: 'myirishtax.com' },
    get cookie() {
      return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
    },
    set cookie(v: string) {
      const [pair, ...attrs] = v.split(';').map((x) => x.trim());
      const [k, val] = pair.split('=');
      if (attrs.some((a) => /^max-age=0$/i.test(a))) delete jar[k];
      else jar[k] = val;
    },
  };
  return doc;
}

describe('GA4 config: off unless a valid measurement id is set', () => {
  it('returns null when unset, empty or invalid', () => {
    expect(ga4MeasurementId({})).toBeNull();
    expect(ga4MeasurementId({ NEXT_PUBLIC_GA_MEASUREMENT_ID: '' })).toBeNull();
    for (const bad of ['UA-12345-1', 'GTM-ABC123', 'G-', 'G-ABC 123', 'XG-ABC123', 'G-ABC-123', 'ca-pub-123']) {
      expect(ga4MeasurementId({ NEXT_PUBLIC_GA_MEASUREMENT_ID: bad })).toBeNull();
    }
  });
  it('accepts a G- id (case-insensitive) and trims spaces', () => {
    expect(ga4MeasurementId(ON)).toBe(VALID);
    expect(ga4MeasurementId({ NEXT_PUBLIC_GA_MEASUREMENT_ID: '  g-abc123  ' })).toBe('g-abc123');
  });
  it('no measurement id is hard-coded in the GA4 files or .env.example', () => {
    for (const f of ['lib/ga4.ts', 'components/GoogleAnalytics.tsx', 'components/Ga4CookieSettingsLink.tsx', '.env.example']) {
      expect(read(f)).not.toMatch(/G-[A-Z0-9]{6,}/);
    }
  });
});

describe('GA4 renders nothing and loads nothing when off or before consent', () => {
  it('server HTML is empty for unset, invalid and valid ids (no script before hydration/consent)', () => {
    for (const env of [{}, { NEXT_PUBLIC_GA_MEASUREMENT_ID: 'UA-1' }, ON]) {
      expect(renderToStaticMarkup(React.createElement(GoogleAnalytics, { env }))).toBe('');
    }
    expect(renderToStaticMarkup(React.createElement(Ga4CookieSettingsLink, { env: {} }))).toBe('');
    expect(renderToStaticMarkup(React.createElement(Ga4CookieSettingsLink, { env: { NEXT_PUBLIC_GA_MEASUREMENT_ID: 'bad' } }))).toBe('');
  });
  it('the loader returns early when there is no valid id, before touching window or document', () => {
    const src = read('components/GoogleAnalytics.tsx');
    expect(src).toContain('if (!id) return;');
    expect(src.indexOf('if (!id) return;')).toBeLessThan(src.indexOf('ensureGa4ConsentDefault(w)'));
    expect(src).toContain('if (shouldLoadGa4(id, consent))');
  });
  it('gtag.js is referenced only in lib/ga4 and is added to the page only inside activateGa4', () => {
    expect(read('lib/ga4.ts')).toContain('https://www.googletagmanager.com/gtag/js?id=');
    for (const f of ['app/layout.tsx', 'components/GoogleAnalytics.tsx', 'components/ConsentBanner.tsx']) {
      expect(read(f)).not.toMatch(/googletagmanager|<script/i);
    }
    expect(ga4ScriptSrc(VALID)).toBe(`https://www.googletagmanager.com/gtag/js?id=${VALID}`);
    const layout = read('app/layout.tsx');
    expect(layout).toContain('<GoogleAnalytics />');
    expect(layout).toContain('<ConsentBanner />');
  });
  it('loads only after an explicit accept; stays gated before a choice and after reject', () => {
    expect(shouldLoadGa4(VALID, null)).toBe(false);
    expect(shouldLoadGa4(VALID, 'denied')).toBe(false);
    expect(shouldLoadGa4(VALID, 'granted')).toBe(true);
    expect(shouldLoadGa4(null, 'granted')).toBe(false);
  });
});

describe('GA4 consent banner', () => {
  it('banner stays hidden on the server; shows the GA4 withdraw link only when GA4 is on and ads are off', () => {
    expect(renderToStaticMarkup(React.createElement(ConsentBanner, { env: ON }))).toBe('');
    const link = renderToStaticMarkup(React.createElement(Ga4CookieSettingsLink, { env: ON }));
    expect(link).toContain('Cookie settings');
    expect(
      renderToStaticMarkup(
        React.createElement(Ga4CookieSettingsLink, {
          env: { ...ON, NEXT_PUBLIC_ADS_ENABLED: 'true', NEXT_PUBLIC_ADSENSE_CLIENT_ID: 'ca-pub-1234567890123456' },
        }),
      ),
    ).toBe('');
  });
  it('banner appears when GA4 is configured, and GA4 choices use equal-prominence Accept / Reject non-essential', () => {
    const banner = read('components/ConsentBanner.tsx');
    expect(banner).toContain('const enabled = adsOn || gaOn;');
    expect(banner).toContain('optional Google Analytics 4, which uses cookies, only if you accept.');
    const start = banner.indexOf('Equal prominence, same labels');
    const gaButtons = banner.slice(start, banner.indexOf(') : (', start));
    const cls = (gaButtons.match(/className="([^"]+)"/g) ?? []);
    expect(cls).toHaveLength(2);
    expect(cls[0]).toBe(cls[1]);
    expect(gaButtons).toContain('Reject non-essential');
  });
});

describe('GA4 Consent Mode v2 and loading', () => {
  const store: Record<string, string> = {};
  beforeAll(() => {
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => (k in store ? store[k] : null),
        setItem: (k: string, v: string) => void (store[k] = v),
        removeItem: (k: string) => void delete store[k],
      },
      dispatchEvent: () => true,
    };
    (globalThis as unknown as { CustomEvent: unknown }).CustomEvent = class {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    };
  });
  afterAll(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { CustomEvent?: unknown }).CustomEvent;
  });
  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];
  });

  it('default is denied for every signal including analytics_storage, pushed once, and loads no script', () => {
    const w: Ga4Window = {};
    const doc = fakeDoc();
    ensureGa4ConsentDefault(w);
    ensureGa4ConsentDefault(w);
    const c = cmds(w);
    expect(c).toHaveLength(1);
    expect(c[0]).toEqual([
      'consent',
      'default',
      { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 },
    ]);
    expect(doc.scripts).toHaveLength(0);
  });

  it('after accept: analytics_storage granted, then gtag.js loaded once with anonymize_ip and no ad personalisation', () => {
    const w: Ga4Window = {};
    const doc = fakeDoc();
    ensureGa4ConsentDefault(w);
    writeConsent('granted');
    syncGa4Consent(w, 'granted', false);
    activateGa4(w, doc as unknown as Document, VALID, false);
    activateGa4(w, doc as unknown as Document, VALID, false);
    const c = cmds(w);
    expect(c[1]).toEqual(['consent', 'update', { analytics_storage: 'granted' }]);
    const config = c.find((x) => x[0] === 'config')!;
    expect(config[1]).toBe(VALID);
    expect(config[2]).toEqual({ anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
    expect(doc.scripts).toHaveLength(1);
    expect(doc.scripts[0]).toMatchObject({ id: GA4_SCRIPT_ID, src: `https://www.googletagmanager.com/gtag/js?id=${VALID}`, async: true });
    expect(w[`ga-disable-${VALID}`]).toBe(false);
  });

  it('ad personalisation is allowed only when ads are configured and consented', () => {
    const w: Ga4Window = {};
    const doc = fakeDoc();
    writeConsent('granted');
    syncGa4Consent(w, 'granted', true);
    activateGa4(w, doc as unknown as Document, VALID, true);
    const c = cmds(w);
    expect(c.find((x) => x[0] === 'consent' && x[1] === 'update')![2]).toEqual({
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
    });
    expect(c.find((x) => x[0] === 'config')![2]).toMatchObject({ allow_ad_personalization_signals: true });
  });

  it('after reject: stays off, analytics denied, GA disabled and _ga cookies cleared', () => {
    const w: Ga4Window = {};
    const doc = fakeDoc();
    doc.cookie = '_ga=GA1.1.1';
    doc.cookie = '_ga_TESTONLY1=GS1.1';
    doc.cookie = 'session=keep';
    writeConsent('denied');
    expect(shouldLoadGa4(VALID, 'denied')).toBe(false);
    deactivateGa4(w, doc as unknown as Document, VALID, false);
    expect(doc.scripts).toHaveLength(0);
    expect(w[`ga-disable-${VALID}`]).toBe(true);
    const upd = cmds(w).find((x) => x[0] === 'consent' && x[1] === 'update')![2] as Record<string, string>;
    expect(upd.analytics_storage).toBe('denied');
    expect(upd.ad_personalization).toBe('denied');
    expect(doc.cookie).toBe('session=keep');
  });

  it('compatible with PR #118: an update that forces analytics_storage denied is corrected only while consent is granted', () => {
    const w: Ga4Window = {};
    ensureGa4ConsentDefault(w);
    writeConsent('granted');
    // What #118's updateConsentMode(w, 'granted') pushes: ad signals granted, analytics_storage always denied.
    w.gtag!('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'denied' });
    let last = cmds(w).at(-1)![2] as Record<string, string>;
    expect(last).toEqual({ ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
    writeConsent('denied');
    w.gtag!('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
    last = cmds(w).at(-1)![2] as Record<string, string>;
    expect(last.analytics_storage).toBe('denied');
    expect(last.ad_storage).toBe('denied');
  });

  it('uses the same consent store and event as the banner', () => {
    expect(CONSENT_KEY).toBe('mit-ads-consent');
    expect(CONSENT_EVENT).toBe('mit-consent-change');
    expect(read('components/GoogleAnalytics.tsx')).toContain('subscribeConsent');
  });
});

describe('privacy, cookies and names', () => {
  const flat = (s: string) => s.replace(/\s+/g, ' ');
  it('/privacy and /cookies describe optional GA4 behind consent under the MyIrishTax brand', () => {
    const privacy = flat(read('app/privacy/page.tsx'));
    const cookies = flat(read('app/cookies/page.tsx'));
    expect(privacy).toContain('Google Analytics 4 is optional and is not active unless MyIrishTax switches it on');
    expect(privacy).toContain('no Google Analytics script is loaded and no analytics cookies are set');
    expect(cookies).toContain('Google Analytics 4 (optional)');
    expect(cookies).toContain('only after you accept optional cookies');
    for (const t of [privacy, cookies]) expect(t).toContain('Cookie settings');
  });
  it('0 personal name or reviewer-claim hits in modified files', () => {
    const files = [
      'lib/ga4.ts',
      'components/GoogleAnalytics.tsx',
      'components/Ga4CookieSettingsLink.tsx',
      'components/ConsentBanner.tsx',
      'app/layout.tsx',
      'app/privacy/page.tsx',
      'app/cookies/page.tsx',
      '.env.example',
      'tests/unit/ga4Consent.test.ts',
    ];
    for (const f of files) {
      expect(read(f)).not.toMatch(new RegExp(['ale'+'ksander','can'+'chaya','mc'+'allen','\\bale'+'ks\\b','\\bAC'+'CA\\b','acco'+'untant'].join('|'), 'i'));
    }
  });
});
