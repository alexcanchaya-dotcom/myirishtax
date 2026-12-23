import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateLossCarryForward } from '../../lib/cgtLossCarryForward';
import { calculateCgt } from '../../lib/capitalGainsTax';
import Helper from '../../app/cgt-payment-deadlines-ireland/CgtLossCarryForwardHelper';
import * as fs from 'fs';
import * as path from 'path';

const calc = (
  gains: number,
  currentLosses: number,
  broughtForward: number,
  period: any = 'december'
) =>
  calculateLossCarryForward({ gains, currentLosses, broughtForward, period });

describe('calculateLossCarryForward', () => {
  it('gains above all losses and the exemption', () => {
    const r = calc(10000, 3000, 2000);
    expect(r.currentLossesUsed).toBe(3000);
    expect(r.broughtForwardUsed).toBe(2000);
    expect(r.exemptionUsed).toBe(1270);
    expect(r.taxableGain).toBe(3730);
    expect(r.cgtDue).toBe(1156.3);
    expect(r.totalCarriedForward).toBe(0);
  });
  it('current-year losses above gains: no tax, exemption unused, everything carried forward', () => {
    const r = calc(2000, 5000, 4000);
    expect(r.cgtDue).toBe(0);
    expect(r.exemptionUsed).toBe(0);
    expect(r.exemptionUnused).toBe(1270);
    expect(r.broughtForwardUsed).toBe(0);
    expect(r.currentLossesCarriedForward).toBe(3000);
    expect(r.broughtForwardCarriedForward).toBe(4000);
    expect(r.totalCarriedForward).toBe(7000);
  });
  it('brought-forward losses are used only as far as needed, not held back for the exemption', () => {
    const r = calc(6000, 1000, 8000);
    expect(r.broughtForwardUsed).toBe(5000);
    expect(r.exemptionUsed).toBe(0);
    expect(r.broughtForwardCarriedForward).toBe(3000);
    expect(r.totalCarriedForward).toBe(3000);
    expect(r.cgtDue).toBe(0);
  });
  it('gains below the exemption with no losses', () => {
    const r = calc(900, 0, 0);
    expect(r.exemptionUsed).toBe(900);
    expect(r.exemptionUnused).toBe(370);
    expect(r.cgtDue).toBe(0);
    expect(r.totalCarriedForward).toBe(0);
  });
  it('33% before 7 Oct 2026, 31% provisional after, with deadlines', () => {
    const a = calc(11270, 0, 0, 'jan-oct6');
    expect(a.rate).toBe(0.33);
    expect(a.provisional).toBe(false);
    expect(a.cgtDue).toBe(3300);
    expect(a.paymentDeadline).toBe('2026-12-15');
    const b = calc(11270, 0, 0, 'oct7-nov');
    expect(b.rate).toBe(0.31);
    expect(b.provisional).toBe(false);
    expect(b.cgtDue).toBe(3100);
    const c = calc(11270, 0, 0, 'december');
    expect(c.paymentDeadline).toBe('2027-01-31');
    expect(c.returnDeadline).toBe('2027-10-31');
  });
  it('matches calculateCgt exactly', () => {
    for (const [g, l, bf] of [
      [10000, 3000, 2000],
      [500, 0, 9000],
      [50000, 12000, 700]
    ]) {
      const r = calc(g, l, bf);
      const c: any = calculateCgt({
        disposalDate: '2026-12-15',
        proceeds: 0,
        acquisitionCost: 0,
        enhancementExpenditure: 0,
        acquisitionCosts: 0,
        disposalCosts: 0,
        otherGains: g,
        otherLosses: l,
        lossesBroughtForward: bf
      });
      expect(r.cgtDue).toBe(c.cgtDue);
      expect(r.totalCarriedForward).toBe(c.lossesCarriedForward);
    }
  });
});

describe('CgtLossCarryForwardHelper SSR', () => {
  const html = renderToStaticMarkup(React.createElement(Helper));
  it('renders the waterfall and ledger', () => {
    expect(html).toContain('CGT loss offset and carry-forward helper');
    expect(html).toContain('Taxable gain');
    expect(html).toContain('€3,730');
    expect(html).toContain('Total carried forward');
    expect(html).toContain('31 January 2027');
    expect(html).toContain('31 October 2027');
    expect(html).toContain('Estimate only, not tax advice.');
  });
  it('guardrails', () => {
    expect(html).not.toMatch(/Aleks|Canchaya|McAllen|ACCA|accountant/i);
    expect(html).not.toContain('760 4985');
    expect(html).not.toContain('Pay by 15 December 2026');
  });
  it('is mounted on the CGT deadlines page', () => {
    const page = fs.readFileSync(
      path.join(__dirname, '../../app/cgt-payment-deadlines-ireland/page.tsx'),
      'utf8'
    );
    expect(page).toContain('<CgtLossCarryForwardHelper />');
  });
});
