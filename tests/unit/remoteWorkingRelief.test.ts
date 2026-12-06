import fs from 'fs';
import path from 'path';
import { pageMeta } from '../../lib/pageMeta';
import {
  calculateRemoteWorkingRelief,
  DAYS_IN_YEAR,
  REMOTE_WORKING_DAILY_ALLOWANCE,
} from '../../lib/remoteWorkingRelief';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('remote working relief', () => {
  it('uses the published €3.20 daily allowance and 365-day year', () => {
    expect(REMOTE_WORKING_DAILY_ALLOWANCE).toBe(3.2);
    expect(DAYS_IN_YEAR).toBe(365);
  });

  it("matches Revenue's Jane example (2023): €1,890, 50 days, 40% → €77.67 allowable, €31.07 relief", () => {
    const r = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, employerPaid: 0, taxRate: 0.4 });
    expect(r.apportionedBills).toBe(258.9);
    expect(r.allowableCost).toBe(77.67);
    expect(r.taxRelief).toBe(31.07);
    expect(r.taxFreeEmployerAllowance).toBe(160);
    expect(r.daysCapped).toBe(false);
    expect(r.employerTaxableExcess).toBe(0);
  });

  it("matches Revenue's Jane figures at the standard rate (20%)", () => {
    const r = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, taxRate: 0.2 });
    expect(r.allowableCost).toBe(77.67);
    expect(r.taxRelief).toBe(15.53);
    const high = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, taxRate: 0.4 });
    expect(high.taxRelief).toBe(31.07);
    expect(r.taxRelief).toBeLessThan(high.taxRelief);
  });

  it("rounds Rob and Mark (Revenue 2024 example) half-up to the cent", () => {
    // Revenue's page shows allowable €116.03 and relief €46.41 after the intermediate €386.79.
    // Half-up rounding of 386.79 × 30% is €116.04, and of €116.04 × 40% is €46.42.
    const r = calculateRemoteWorkingRelief({ bills: 780, remoteDays: 181, taxRate: 0.4 });
    expect(r.apportionedBills).toBe(386.79);
    expect(r.allowableCost).toBe(116.04);
    expect(r.taxRelief).toBe(46.42);
  });

  it('takes a payment at the €3.20 ceiling off the claim with no taxable excess', () => {
    const some = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, employerPaid: 160, taxRate: 0.4 });
    expect(some.afterEmployer).toBe(98.9);
    expect(some.allowableCost).toBe(29.67);
    expect(some.taxRelief).toBeGreaterThan(0);
    expect(some.employerTaxableExcess).toBe(0);
  });

  it('flags a payment just above the €3.20 × days ceiling as taxable, and still allows a claim', () => {
    const r = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, employerPaid: 161, taxRate: 0.4 });
    expect(r.taxFreeEmployerAllowance).toBe(160);
    expect(r.employerTaxableExcess).toBe(1);
    expect(r.afterEmployer).toBe(97.9);
    expect(r.taxRelief).toBeGreaterThan(0);
  });

  it('floors the claim at €0 when the employer payment covers the bills counted for those days', () => {
    const r = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, employerPaid: 10000, taxRate: 0.4 });
    expect(r.afterEmployer).toBe(0);
    expect(r.allowableCost).toBe(0);
    expect(r.taxRelief).toBe(0);
    expect(r.employerTaxableExcess).toBe(10000 - 160);
  });

  it('treats zero bills as no claim, while the tax-free employer allowance still follows the days', () => {
    const r = calculateRemoteWorkingRelief({ bills: 0, remoteDays: 50, taxRate: 0.4 });
    expect(r.apportionedBills).toBe(0);
    expect(r.allowableCost).toBe(0);
    expect(r.taxRelief).toBe(0);
    expect(r.taxFreeEmployerAllowance).toBe(160);
  });

  it('caps days above 365 at 365 and matches a full-year estimate', () => {
    const capped = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 500, taxRate: 0.4 });
    const fullYear = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 365, taxRate: 0.4 });
    expect(capped.remoteDays).toBe(365);
    expect(capped.daysCapped).toBe(true);
    expect(fullYear.daysCapped).toBe(false);
    expect(capped.taxRelief).toBe(fullYear.taxRelief);
    expect(capped.taxRelief).toBeGreaterThan(0);
  });

  it('treats empty, negative or non-numeric amounts as 0 and floors fractional days', () => {
    const r = calculateRemoteWorkingRelief({
      bills: Number.NaN,
      remoteDays: 50.8,
      employerPaid: -20,
      taxRate: 0.4,
    });
    expect(r.bills).toBe(0);
    expect(r.remoteDays).toBe(50);
    expect(r.daysCapped).toBe(false);
    expect(r.employerPaid).toBe(0);
    expect(r.taxRelief).toBe(0);
  });

  it('page wiring: meta, OG tags, trust strip, related box, sitemap, menu, footer', () => {
    const page = read('app/remote-working-relief/page.tsx');
    const client = read('app/remote-working-relief/RemoteWorkingReliefClient.tsx');
    expect(page).toContain("path: '/remote-working-relief'");
    expect(page).toContain("title: 'Working from home tax relief calculator (Ireland) | MyIrishTax'");
    expect(page).toContain('Relief is income tax only, not USC or PRSI.');
    const meta = pageMeta({
      title: 'Working from home tax relief calculator (Ireland) | MyIrishTax',
      description:
        'Estimate Irish Remote Working Relief on electricity, heating and broadband, and the €3.20 a day your employer may pay tax-free. Relief is income tax only, not USC or PRSI. Estimate only; not financial or tax advice.',
      path: '/remote-working-relief',
    });
    expect(meta.openGraph).toMatchObject({
      title: 'Working from home tax relief calculator (Ireland) | MyIrishTax',
      url: 'https://myirishtax.com/remote-working-relief',
    });
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'Working from home tax relief calculator (Ireland) | MyIrishTax',
    });
    expect(meta.alternates).toEqual({ canonical: '/remote-working-relief' });
    expect(client).toContain('<TrustStrip');
    expect(client).toContain('<TaxDisclaimer />');
    expect(client).toContain('<RelatedCalculators current="remote-working" />');
    expect(read('app/sitemap.ts')).toContain("'/remote-working-relief': '2026-12-05'");
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/remote-working-relief'");
    expect(read('components/NavBar.tsx')).toContain("href: '/remote-working-relief'");
    expect(read('app/layout.tsx')).toContain('href="/remote-working-relief"');
  });

  it('copy says income tax only, not USC or PRSI, and lists both 20% and 40% rates', () => {
    const client = read('app/remote-working-relief/RemoteWorkingReliefClient.tsx');
    const page = read('app/remote-working-relief/page.tsx');
    expect(client).toContain('The relief reduces income tax only, not USC or PRSI.');
    expect(client).toContain('It does not reduce USC or PRSI.');
    expect(client).toContain("Income tax you may get back{taxRate === '0.2' ? ' (at 20%)' : ' (at 40%)'}");
    expect(client).toContain("label: '40% (higher rate)'");
    expect(client).toContain("label: '20% (standard rate)'");
    expect(page).toContain('Relief is income tax only, not USC or PRSI.');
    expect(client + page).not.toMatch(/accountant|\bACCA\b/i);
  });

  it('shows a days-capped notice, a taxable-excess line, and a zero-claim note in the results', () => {
    const client = read('app/remote-working-relief/RemoteWorkingReliefClient.tsx');
    expect(client).toContain('This estimate uses 365 days, the number of days in 2026. Extra days are left out.');
    expect(client).toContain('Any employer payment above that, {euro(r.employerTaxableExcess)} here, is taxable.');
    expect(client).toContain('there is no Remote');
    expect(client).toContain('Working Relief to claim.');
    expect(client).toContain('After deducting the employer payment of {euro(r.employerPaid)}');
  });

  it('uses labelled text inputs with phone keypad hints, stacks the form on small screens, and announces results', () => {
    const client = read('app/remote-working-relief/RemoteWorkingReliefClient.tsx');
    expect(client).toContain('<CalculatorInput');
    expect(client).not.toContain('type="number"');
    expect(client).toContain('inputMode="numeric"');
    expect(client).toContain('className="card grid gap-4 md:grid-cols-2"');
    expect(client).toContain('aria-live="polite"');
    const input = read('components/CalculatorInput.tsx');
    expect(input).toContain('htmlFor={inputId}');
    expect(input).toContain('aria-describedby={hintId}');
    expect(input).toContain('py-3');
    expect(input).toContain("inputMode = 'decimal'");
  });
});
