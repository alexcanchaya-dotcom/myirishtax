import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CgtProCta } from '../../components/paywall/CgtProCta';
import { CGT_NOTE_TAX_YEAR, cgtDeadlineDates } from '../../lib/billing/cgtDeadlines';
import { isStripeCheckoutEnabled } from '../../lib/config/payments';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const render = (env: Record<string, string | undefined>, taxYear?: number) =>
  renderToStaticMarkup(React.createElement(CgtProCta, { env, taxYear }));

describe('CgtProCta (off by default)', () => {
  it('renders nothing unless card checkout is switched on', () => {
    expect(render({})).toBe('');
    expect(render({ NEXT_PUBLIC_STRIPE_ENABLED: 'false' })).toBe('');
    expect(render({ NEXT_PUBLIC_STRIPE_ENABLED: 'TRUE' })).toBe('');
    expect(isStripeCheckoutEnabled({})).toBe(false);
  });

  it('with checkout on: both Revenue payment dates, what Professional includes, a link to the plans', () => {
    const html = render({ NEXT_PUBLIC_STRIPE_ENABLED: 'true' }, 2026);
    expect(html).toContain('data-testid="cgt-pro-cta"');
    expect(html).toContain('15 December 2026');
    expect(html).toContain('1 January to 30 November 2026');
    expect(html).toContain('31 January 2027');
    expect(html).toContain('disposals in December 2026');
    expect(html).toContain('CSV transaction imports');
    expect(html).toContain('href="/dashboard/subscription"');
    expect(html).toContain('not tax advice');
  });

  it('makes no invented claims: no statistics, testimonials, urgency, accountant or guarantee wording', () => {
    const src = render({ NEXT_PUBLIC_STRIPE_ENABLED: 'true' });
    expect(src).not.toMatch(/accountant|ACCA|reviewed|testimonial|\d+\s?%|\d[\d,]*\+? (users|customers|people)|hurry|last chance|only \d+|days? left|guarantee/i);
  });
});

describe('deadline dates', () => {
  it('15 December this year for 1 Jan to 30 Nov, 31 January next year for December', () => {
    expect(cgtDeadlineDates(2026)).toEqual({ janToNov: '15 December 2026', december: '31 January 2027' });
    expect(cgtDeadlineDates(2027)).toEqual({ janToNov: '15 December 2027', december: '31 January 2028' });
    expect(CGT_NOTE_TAX_YEAR).toBe(2026);
  });
});

describe('where the CTA is mounted', () => {
  it('on the CGT-related guides, and not as a link inside a public page', () => {
    expect(read('app/second-income-form-12/page.tsx')).toContain('<CgtProCta />');
    expect(read('app/exit-tax-ireland/page.tsx')).toContain('<CgtProCta />');
    expect(read('app/second-income-form-12/page.tsx')).not.toContain('/dashboard/subscription');
    expect(read('app/exit-tax-ireland/page.tsx')).not.toContain('/dashboard/subscription');
  });
});

describe('upgrade buttons surface errors', () => {
  it('the paywall modal and subscription page use the shared helpers and show an alert', () => {
    for (const f of ['components/paywall/PaywallModal.tsx', 'app/dashboard/subscription/page.tsx']) {
      const src = read(f);
      expect(src).toContain('startCheckout');
      expect(src).toContain('role="alert"');
      expect(src).not.toContain("fetch(\"/api/stripe/checkout\"");
    }
    const sub = read('app/dashboard/subscription/page.tsx');
    expect(sub).toContain('openBillingPortal');
    expect(sub).not.toContain('TODO: Create Stripe customer portal session');
    expect(sub).toContain('checkout=');
    expect(sub).toContain('Checkout was cancelled. You have not been charged.');
  });
});
