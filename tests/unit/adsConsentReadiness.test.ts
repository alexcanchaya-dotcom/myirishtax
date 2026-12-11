import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AdSlot } from '../../components/AdSlot';
import { ConsentBanner } from '../../components/ConsentBanner';
import { ConsentMode } from '../../components/ConsentMode';
import { CookieSettingsLink } from '../../components/CookieSettingsLink';
import { adsConfig, adsTxt } from '../../lib/ads';
import { isAdFreePath, isPaidSubscriber, shouldLoadAds } from '../../lib/adPolicy';
import { clearConsent, CONSENT_EVENT, CONSENT_KEY, readConsent, writeConsent } from '../../lib/consent';
import {
  consentModeParams,
  ensureConsentModeDefault,
  updateConsentMode,
  type ConsentModeWindow,
} from '../../lib/consentMode';
import { GET } from '../../app/ads.txt/route';

const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
const ON = {
  NEXT_PUBLIC_ADS_ENABLED: 'true',
  NEXT_PUBLIC_ADSENSE_CLIENT_ID: 'ca-pub-1234567890123456',
  NEXT_PUBLIC_ADSENSE_SLOT_FOOTER: '222',
};

describe('consent gating: no ad script before an explicit accept', () => {
  const base = { configured: true, hasSlot: true, pathname: '/contractor-calculator', paid: false };

  it('loads only after Accept', () => {
    expect(shouldLoadAds({ ...base, consent: 'granted' })).toBe(true);
  });
  it('stays off before any choice and after Reject', () => {
    expect(shouldLoadAds({ ...base, consent: null })).toBe(false);
    expect(shouldLoadAds({ ...base, consent: 'denied' })).toBe(false);
  });
  it('stays off when ads are not configured or the slot id is missing', () => {
    expect(shouldLoadAds({ ...base, consent: 'granted', configured: false })).toBe(false);
    expect(shouldLoadAds({ ...base, consent: 'granted', hasSlot: false })).toBe(false);
  });
  it('never on legal, sign-in, account or checkout pages, and never for paid subscribers', () => {
    for (const p of ['/privacy', '/terms', '/cookies', '/disclaimer', '/auth/signin', '/dashboard', '/dashboard/subscription', '/checkout', '/pricing', '/api/x']) {
      expect(isAdFreePath(p)).toBe(true);
      expect(shouldLoadAds({ ...base, consent: 'granted', pathname: p })).toBe(false);
    }
    for (const p of ['/', '/contractor-calculator', '/exit-tax-ireland', '/privacy-notes-guide']) {
      expect(isAdFreePath(p)).toBe(false);
    }
    expect(isPaidSubscriber('PREMIUM', 'active')).toBe(true);
    expect(isPaidSubscriber('PROFESSIONAL', 'active')).toBe(true);
    expect(isPaidSubscriber('PREMIUM', 'cancelled')).toBe(false);
    expect(isPaidSubscriber('FREE', 'active')).toBe(false);
    expect(isPaidSubscriber(undefined, undefined)).toBe(false);
    expect(shouldLoadAds({ ...base, consent: 'granted', paid: true })).toBe(false);
  });

  it('server HTML has no ad markup or script, even with ads configured and no choice made', () => {
    for (const html of [
      renderToStaticMarkup(React.createElement(AdSlot, { slot: 'footer', env: ON })),
      renderToStaticMarkup(React.createElement(AdSlot, { slot: 'footer', env: {} })),
      renderToStaticMarkup(React.createElement(ConsentBanner, { env: ON })),
      renderToStaticMarkup(React.createElement(ConsentMode, { env: ON })),
      renderToStaticMarkup(React.createElement(ConsentBanner, { env: {} })),
      renderToStaticMarkup(React.createElement(CookieSettingsLink, { env: {} })),
    ]) {
      expect(html).not.toMatch(/googlesyndication|adsbygoogle|<script/i);
    }
    expect(renderToStaticMarkup(React.createElement(AdSlot, { slot: 'footer', env: {} }))).toBe('');
    expect(renderToStaticMarkup(React.createElement(CookieSettingsLink, { env: {} }))).toBe('');
  });

  it('Google script is added only inside the gated branch of AdSlot, and not anywhere else in the app', () => {
    const slot = read('components/AdSlot.tsx');
    expect(slot).toContain('if (!cfg || !slotId || !allowed || !ready) return null;');
    expect(slot.indexOf('pagead2.googlesyndication.com')).toBeGreaterThan(slot.indexOf('return null;'));
    for (const f of ['app/layout.tsx', 'components/ConsentBanner.tsx', 'components/ConsentMode.tsx', 'lib/consentMode.ts']) {
      expect(read(f)).not.toMatch(/googlesyndication|googletagmanager|adsbygoogle\.js/);
    }
  });
});

describe('Google Consent Mode v2', () => {
  it('default is denied for every signal, including analytics, and is pushed once', () => {
    const w: ConsentModeWindow = {};
    ensureConsentModeDefault(w);
    ensureConsentModeDefault(w);
    expect(w.dataLayer).toHaveLength(1);
    expect(Array.from(w.dataLayer![0] as ArrayLike<unknown>)).toEqual([
      'consent',
      'default',
      {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
        wait_for_update: 500,
      },
    ]);
  });

  it('accept updates ad signals to granted; reject, no choice and reopening go back to denied', () => {
    expect(consentModeParams('granted')).toEqual({
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'denied',
    });
    expect(consentModeParams('denied').ad_storage).toBe('denied');
    expect(consentModeParams(null).ad_user_data).toBe('denied');
    const w: ConsentModeWindow = {};
    ensureConsentModeDefault(w);
    updateConsentMode(w, 'granted');
    updateConsentMode(w, 'denied');
    const cmds = w.dataLayer!.map((c) => Array.from(c as ArrayLike<unknown>));
    expect(cmds[1]).toEqual(['consent', 'update', expect.objectContaining({ ad_storage: 'granted', ad_personalization: 'granted' })]);
    expect(cmds[2]).toEqual(['consent', 'update', expect.objectContaining({ ad_storage: 'denied' })]);
  });
});

describe('consent store and Cookie settings', () => {
  const store: Record<string, string> = {};
  const events: string[] = [];
  const win = {
    localStorage: {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => void (store[k] = v),
      removeItem: (k: string) => void delete store[k],
    },
    dispatchEvent: (e: Event) => void events.push(e.type),
  };
  beforeAll(() => {
    (globalThis as unknown as { window: unknown }).window = win;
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

  it('stores Accept and Reject, and Cookie settings clears the choice so the banner asks again', () => {
    expect(readConsent()).toBeNull();
    writeConsent('granted');
    expect(readConsent()).toBe('granted');
    writeConsent('denied');
    expect(readConsent()).toBe('denied');
    clearConsent();
    expect(readConsent()).toBeNull();
    expect(store[CONSENT_KEY]).toBeUndefined();
    expect(events.filter((e) => e === CONSENT_EVENT)).toHaveLength(3);
  });
});

describe('banner, footer link and layout wiring', () => {
  const banner = read('components/ConsentBanner.tsx');
  it('Accept and Reject non-essential have equal prominence (same style and size)', () => {
    const buttons = banner.match(/<button[\s\S]*?<\/button>/g) ?? [];
    expect(buttons).toHaveLength(2);
    const cls = buttons.map((b) => /className="([^"]+)"/.exec(b)![1]);
    expect(cls[0]).toBe(cls[1]);
    expect(banner).toContain('Reject non-essential');
    expect(banner).toContain('>\n            Accept\n          </button>');
    expect(banner).not.toContain('No thanks');
  });
  it('layout mounts consent mode, the banner, the footer Cookie settings link and one ad slot below the content', () => {
    const layout = read('app/layout.tsx');
    expect(layout).toContain('<ConsentMode />');
    expect(layout).toContain('<ConsentBanner />');
    expect(layout).toContain('<CookieSettingsLink />');
    expect(layout).toContain('<SiteAdvert />');
    expect(layout.indexOf('<SiteAdvert />')).toBeGreaterThan(layout.indexOf('{children}'));
    expect(layout.indexOf('<SiteAdvert />')).toBeLessThan(layout.indexOf('<footer'));
    expect(read('components/CookieSettingsLink.tsx')).toContain('Cookie settings');
  });
});

describe('ads.txt', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('is 404 with no env var and never contains an invented pub- id', async () => {
    delete process.env.NEXT_PUBLIC_ADS_ENABLED;
    delete process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
    const res = GET();
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('Not found');
    expect(adsTxt({})).toBeNull();
    expect(read('app/ads.txt/route.ts') + read('lib/ads.ts')).not.toMatch(/pub-\d{6,}/);
  });

  it('returns Google’s line built from the env id when ads are enabled', async () => {
    process.env.NEXT_PUBLIC_ADS_ENABLED = 'true';
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID = 'ca-pub-9999999999999999';
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    expect(await res.text()).toBe('google.com, pub-9999999999999999, DIRECT, f08c47fec0942fa0\n');
  });

  it('is 404 when the id is malformed or the flag is off', () => {
    process.env.NEXT_PUBLIC_ADS_ENABLED = 'true';
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID = 'pub-XXXX';
    expect(GET().status).toBe(404);
    process.env.NEXT_PUBLIC_ADS_ENABLED = 'false';
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID = 'ca-pub-9999999999999999';
    expect(GET().status).toBe(404);
    expect(adsConfig({})).toBeNull();
  });
});

describe('privacy and cookie copy; no personal name', () => {
  const flat = (t: string) => t.replace(/\s+/g, ' ');
  const privacy = flat(read('app/privacy/page.tsx'));
  const cookies = flat(read('app/cookies/page.tsx'));
  it('describe the consent choice and optional Google AdSense, with the MyIrishTax brand', () => {
    for (const t of [privacy, cookies]) {
      expect(t).toContain('Google');
      expect(t).toContain('Cookie settings');
      expect(t).toContain('Reject non-essential');
      expect(t).toContain('Last updated: December 2026');
    }
    expect(privacy).toContain('MyIrishTax may show ads from Google AdSense');
    expect(privacy).toContain('policies.google.com/technologies/ads');
    expect(privacy).not.toContain('We do not run advertising trackers.');
    expect(cookies).toContain('no advertising cookies are set');
  });
  it('no personal name or accountant wording in any file this change touches', () => {
    const files = [
      'lib/consentMode.ts', 'lib/adPolicy.ts', 'lib/consent.ts', 'components/AdSlot.tsx', 'components/SiteAdvert.tsx',
      'components/ConsentMode.tsx', 'components/CookieSettingsLink.tsx', 'components/ConsentBanner.tsx',
      'app/layout.tsx', 'app/privacy/page.tsx', 'app/cookies/page.tsx', '.env.example',
    ];
    for (const f of files) {
      const text = read(f);
      expect(text).not.toMatch(/aleksander|canchaya|mcallen|aleks|\bACCA\b|accountant/i);
    }
  });
});
