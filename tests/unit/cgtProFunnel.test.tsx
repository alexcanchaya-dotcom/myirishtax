import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CgtProCta } from '../../components/paywall/CgtProCta';
import { isStripeCheckoutEnabled } from '../../lib/config/payments';
import { calculateCgt } from '../../lib/capitalGainsTax';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';
import CgtPage from '../../app/capital-gains-tax-calculator/page';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const ON = { NEXT_PUBLIC_STRIPE_ENABLED: 'true' };
const render = (env: Record<string, string | undefined>, now?: Date | string | number) =>
  renderToStaticMarkup(React.createElement(CgtProCta, { env, now }));

describe('CgtProCta: hidden unless card checkout is on', () => {
  it('renders nothing with no flag, flag off or a look-alike value', () => {
    expect(render({}, '2026-12-12')).toBe('');
    expect(render({ NEXT_PUBLIC_STRIPE_ENABLED: 'false' }, '2026-12-12')).toBe('');
    expect(render({ NEXT_PUBLIC_STRIPE_ENABLED: 'TRUE' }, '2026-12-12')).toBe('');
    expect(render({ NEXT_PUBLIC_STRIPE_ENABLED: '1' }, '2026-12-12')).toBe('');
    expect(isStripeCheckoutEnabled({})).toBe(false);
  });
});

describe('CgtProCta: what it says on each date', () => {
  it('12 Dec 2026: 15 December and 31 January', () => {
    const html = render(ON, '2026-12-12');
    expect(html).toContain('data-testid="cgt-pro-cta"');
    expect(html).toContain('data-phase="before-dec-15"');
    expect(html).toContain('1 January to 30 November 2026 is due by 15 December 2026');
    expect(html).toContain('December 2026 is due by 31 January 2027');
  });

  it('15 Dec 2026: still both dates', () => {
    expect(render(ON, '2026-12-15')).toContain('data-phase="before-dec-15"');
  });

  it('16 and 31 Dec 2026: the 15 December date has passed, 31 January 2027 for December disposals', () => {
    for (const day of ['2026-12-16', '2026-12-31']) {
      const html = render(ON, day);
      expect(html).toContain('data-phase="after-dec-15"');
      expect(html).toContain('The 15 December 2026 payment date has passed.');
      expect(html).toContain('disposals in December 2026 is due by 31 January 2027');
    }
  });

  it('10 and 31 Jan 2027: December 2026 disposals, 31 January 2027', () => {
    for (const day of ['2027-01-10', '2027-01-31']) {
      const html = render(ON, day);
      expect(html).toContain('data-phase="january"');
      expect(html).toContain('disposals in December 2026 is due by 31 January 2027');
      expect(html).not.toContain('payment date has passed');
    }
  });

  it('1 Feb 2027: back to the new year, 15 December 2027', () => {
    const html = render(ON, '2027-02-01');
    expect(html).toContain('data-phase="before-dec-15"');
    expect(html).toContain('due by 15 December 2027');
    expect(html).toContain('due by 31 January 2028');
    expect(html).not.toContain('2026');
  });

  it('always: what Professional includes, a link to the plans, and not tax advice', () => {
    const html = render(ON, '2026-12-12');
    expect(html).toContain('CSV transaction imports');
    expect(html).toContain('href="/dashboard/subscription"');
    expect(html).toContain('not tax advice');
  });

  it('without a fixed date the server render leaves the date line out (the browser fills it in), and does not crash', () => {
    const html = render(ON);
    expect(html).toContain('data-testid="cgt-pro-cta"');
    expect(html).not.toContain('data-testid="cgt-deadline-note"');
  });

  it('no invented claims: no statistics, testimonials, urgency, accountant or guarantee wording', () => {
    for (const day of ['2026-12-12', '2026-12-16', '2027-01-10', '2027-02-01']) {
      expect(render(ON, day)).not.toMatch(/accountant|ACCA|reviewed|testimonial|\d+\s?%|\d[\d,]*\+? (users|customers|people)|hurry|last chance|only \d+|days? left|guarantee/i);
    }
  });
});

describe('mounting on /capital-gains-tax-calculator', () => {
  const saved = process.env.NEXT_PUBLIC_STRIPE_ENABLED;
  afterEach(() => {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_STRIPE_ENABLED;
    else process.env.NEXT_PUBLIC_STRIPE_ENABLED = saved;
  });

  it('the calculator mounts <CgtProCta /> itself, and the page file is left as on main', () => {
    const client = read('app/capital-gains-tax-calculator/CapitalGainsTaxClient.tsx');
    expect(client).toContain("import { CgtProCta } from '@/components/paywall/CgtProCta'");
    expect(client).toContain('<CgtProCta />');
    expect(read('app/capital-gains-tax-calculator/page.tsx')).not.toContain('CgtProCta');
  });

  it('with the flag off the page has no upgrade note and no link to the plans', () => {
    delete process.env.NEXT_PUBLIC_STRIPE_ENABLED;
    const html = renderToStaticMarkup(React.createElement(React.Fragment, null, CgtPage()));
    expect(html).toContain('Irish capital gains tax (CGT) calculator, 2026');
    expect(html).not.toContain('cgt-pro-cta');
    expect(html).not.toContain('/dashboard/subscription');
    expect(html).not.toContain('Selling shares or crypto');
  });

  it('with the flag on the page shows the note once, after the estimate and before the explanation', () => {
    process.env.NEXT_PUBLIC_STRIPE_ENABLED = 'true';
    const html = renderToStaticMarkup(React.createElement(React.Fragment, null, CgtPage()));
    expect(html.match(/data-testid="cgt-pro-cta"/g)).toHaveLength(1);
    expect(html.indexOf('Your estimate')).toBeLessThan(html.indexOf('cgt-pro-cta'));
    expect(html.indexOf('cgt-pro-cta')).toBeLessThan(html.indexOf('How the tax is worked out'));
  });

  it('the calculator renders the note itself when the flag is on, and nothing when it is off', () => {
    const saved = process.env.NEXT_PUBLIC_STRIPE_ENABLED;
    process.env.NEXT_PUBLIC_STRIPE_ENABLED = 'true';
    expect(renderToStaticMarkup(React.createElement(CapitalGainsTaxClient))).toContain('cgt-pro-cta');
    delete process.env.NEXT_PUBLIC_STRIPE_ENABLED;
    expect(renderToStaticMarkup(React.createElement(CapitalGainsTaxClient))).not.toContain('cgt-pro-cta');
    if (saved !== undefined) process.env.NEXT_PUBLIC_STRIPE_ENABLED = saved;
  });

  it("the calculator's own pay-by date still follows the disposal date the visitor enters, not today's date", () => {
    const base = { proceeds: 11000, acquisitionCost: 1000, enhancementExpenditure: 0, acquisitionCosts: 0, disposalCosts: 0, otherGains: 0, otherLosses: 0, lossesBroughtForward: 0 };
    const dec = calculateCgt({ ...base, disposalDate: '2026-12-20' });
    const nov = calculateCgt({ ...base, disposalDate: '2026-11-30' });
    expect(dec.supported && dec.paymentDeadline).toBe('2027-01-31');
    expect(nov.supported && nov.paymentDeadline).toBe('2026-12-15');
  });
});

describe('other CGT pages', () => {
  it('the guides still mount the note and still do not link to the plans themselves', () => {
    for (const f of ['app/second-income-form-12/page.tsx', 'app/exit-tax-ireland/page.tsx']) {
      expect(read(f)).toContain('<CgtProCta />');
      expect(read(f)).not.toContain('/dashboard/subscription');
    }
  });
});

describe('upgrade buttons surface errors', () => {
  it('the paywall modal and subscription page use the shared helpers and show an alert', () => {
    for (const f of ['components/paywall/PaywallModal.tsx', 'app/dashboard/subscription/page.tsx']) {
      const src = read(f);
      expect(src).toContain('startCheckout');
      expect(src).toContain('role="alert"');
    }
  });
});
