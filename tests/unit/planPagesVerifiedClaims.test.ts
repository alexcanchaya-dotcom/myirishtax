import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
const flat = (t: string) => t.replace(/\s+/g, ' ');

const PLAN_UI = ['app/dashboard/subscription/page.tsx', 'components/paywall/PaywallModal.tsx', 'components/paywall/CgtProCta.tsx'];
const files = Object.fromEntries(PLAN_UI.map((f) => [f, flat(read(f))]));

describe('plan, subscription and paywall pages only make verified claims', () => {
  it.each(PLAN_UI)('%s has no 7-day money-back guarantee or refund promise', (f) => {
    expect(files[f]).not.toMatch(/money[- ]back|guarantee|refund/i);
  });

  it('replaces the guarantee with factual monthly billing and cancellation copy', () => {
    expect(files['app/dashboard/subscription/page.tsx']).toContain(
      'Paid plans are billed monthly. You can cancel at any time from Manage Subscription, which opens the billing portal.',
    );
    expect(files['components/paywall/PaywallModal.tsx']).toContain(
      'Paid plans are billed monthly. You can cancel at any time from the billing portal.',
    );
    // "Manage Subscription" really opens the Stripe billing portal.
    expect(read('app/dashboard/subscription/page.tsx')).toContain('openBillingPortal');
  });

  it.each(PLAN_UI)('%s promises no priority support, SLA or support tier', (f) => {
    expect(files[f]).not.toMatch(/priority support|priority|\bSLA\b|24\/7|response time/i);
  });

  it('keeps the plain support contact on the subscription page', () => {
    expect(files['app/dashboard/subscription/page.tsx']).toContain('Contact us at support@myirishtax.com');
  });

  it.each(PLAN_UI)('%s shows no hardcoded yearly price or yearly saving', (f) => {
    expect(files[f]).not.toMatch(/€79|€199|\/year|per year|save 3\d%/i);
  });

  it.each(PLAN_UI)('%s does not list free calculators or free features as paid', (f) => {
    expect(files[f]).not.toMatch(
      /redundancy calculator|contractor(\/self-employed)? calculator|all tax years|current year only|scenario comparisons/i,
    );
  });

  it.each(PLAN_UI)('%s does not sell the unbuilt rental calculator or other unbuilt paid items', (f) => {
    expect(files[f]).not.toMatch(
      /rental|PDF export|downloadable export|AI tax assistant|ChatGPT|full tax return|multi-year|unlimited saved|dividends, foreign income/i,
    );
  });

  it('the rental calculator page is still "Coming soon", so it must not be sold', () => {
    expect(read('app/rental-calculator/page.tsx')).toMatch(/Coming soon/);
  });

  it('free calculators are public pages with no paywall gate', () => {
    for (const p of ['app/redundancy-calculator', 'app/contractor-calculator']) {
      for (const f of fs.readdirSync(path.join(root, p))) {
        expect(read(`${p}/${f}`)).not.toMatch(/FeatureGate|PaywallModal/);
      }
    }
  });

  it('lists only what is gated today: saving (Premium) and CSV import plus portfolio (Professional)', () => {
    for (const f of ['app/dashboard/subscription/page.tsx', 'components/paywall/PaywallModal.tsx']) {
      expect(files[f]).toContain('Save up to 10 calculations');
      expect(files[f]).toContain('CSV transaction imports');
      expect(files[f]).toContain('Portfolio view with CGT by disposal date');
    }
    // Saving is gated to paid tiers in the API; portfolio and import are gated to Professional.
    expect(read('app/api/calculations/save/route.ts')).toContain('session.user.subscriptionTier === "FREE"');
    expect(read('app/api/portfolio/summary/route.ts')).toContain("session.user.subscriptionTier !== 'PROFESSIONAL'");
    expect(read('app/portfolio/import/page.tsx')).toContain('<FeatureGate feature="uploadCSV">');
  });

  it('Free plan copy says the calculators and all supported tax years are free', () => {
    expect(files['app/dashboard/subscription/page.tsx']).toContain('PAYE take-home calculator, all supported tax years');
    expect(files['app/dashboard/subscription/page.tsx']).toContain('View results on screen, no account needed');
  });

  it.each(PLAN_UI)(
    '%s has no personal name and no accountant/ACCA claim',
    (f) => {
      const text = read(f);
      expect(text).not.toMatch(/aleksander|canchaya|mcallen|aleks/i);
      expect(text).not.toMatch(/\bACCA\b|accountant/i);
    },
  );
});
