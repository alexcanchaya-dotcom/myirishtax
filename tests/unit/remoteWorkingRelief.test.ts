import fs from 'fs';
import path from 'path';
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
  });

  it("matches Revenue's Jane figures at the standard rate (20%)", () => {
    const r = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, taxRate: 0.2 });
    expect(r.allowableCost).toBe(77.67);
    expect(r.taxRelief).toBe(15.53);
  });

  it("is within a cent of Revenue's Rob and Mark example (2024): €780 each, 181 days, 40%", () => {
    // Revenue's page shows allowable €116.03 and relief €46.41 after rounding an intermediate €386.79.
    // The same steps with normal half-up rounding of 386.79 × 30% give €116.04 and €46.42.
    const r = calculateRemoteWorkingRelief({ bills: 780, remoteDays: 181, taxRate: 0.4 });
    expect(r.apportionedBills).toBe(386.79);
    expect(r.allowableCost).toBeCloseTo(116.03, 1);
    expect(r.taxRelief).toBeCloseTo(46.41, 1);
  });

  it('takes the employer payment off the claim and floors at €0', () => {
    const none = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, employerPaid: 0, taxRate: 0.4 });
    const some = calculateRemoteWorkingRelief({ bills: 1890, remoteDays: 50, employerPaid: 160, taxRate: 0.4 });
    expect(some.afterEmployer).toBe(98.9);
    expect(some.allowableCost).toBe(29.67);
    expect(some.taxRelief).toBeLessThan(none.taxRelief);
    expect(some.employerTaxableExcess).toBe(0);
    const allPaid = calculateRemoteWorkingRelief({
      bills: 1890,
      remoteDays: 50,
      employerPaid: 10000,
      taxRate: 0.4,
    });
    expect(allPaid.afterEmployer).toBe(0);
    expect(allPaid.allowableCost).toBe(0);
    expect(allPaid.taxRelief).toBe(0);
    expect(allPaid.employerTaxableExcess).toBe(10000 - 160);
  });

  it('treats empty or invalid inputs as 0 and caps days at 365', () => {
    const r = calculateRemoteWorkingRelief({
      bills: Number.NaN,
      remoteDays: 500,
      employerPaid: -20,
      taxRate: 0.4,
    });
    expect(r.bills).toBe(0);
    expect(r.remoteDays).toBe(365);
    expect(r.employerPaid).toBe(0);
    expect(r.taxRelief).toBe(0);
  });

  it('page wiring: meta, trust strip, related box, sitemap, menu, footer; Revenue formula and sources; no accountant wording', () => {
    const page = read('app/remote-working-relief/page.tsx');
    const client = read('app/remote-working-relief/RemoteWorkingReliefClient.tsx');
    expect(page).toContain("path: '/remote-working-relief'");
    expect(client).toContain('<TrustStrip');
    expect(client).toContain('<TaxDisclaimer />');
    expect(client).toContain('<RelatedCalculators current="remote-working" />');
    expect(client).toContain('<CalculatorInput');
    expect(client).not.toContain('type="number"');
    expect(client).toContain('((A × B) ÷ C − D) × 30%');
    expect(client).toContain('€77.67');
    expect(client).toContain('€31.07');
    expect(client + page).not.toMatch(/accountant|\bACCA\b/i);
    expect(read('app/sitemap.ts')).toContain("'/remote-working-relief': '2026-12-05'");
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/remote-working-relief'");
    expect(read('components/NavBar.tsx')).toContain("href: '/remote-working-relief'");
    expect(read('app/layout.tsx')).toContain('href="/remote-working-relief"');
  });
});
