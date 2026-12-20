import React from 'react';
import { readFileSync } from 'fs';
import { join } from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  compareEtfVsCgt,
  cgtRateForPeriod,
  paymentNote,
  ETF_CGT_PERIODS
} from '../../lib/etfVsCgtHelper';
import EtfVsCgtComparisonHelper from '../../app/exit-tax-ireland/EtfVsCgtComparisonHelper';

const base = {
  gain: 10000,
  losses: 0,
  period: 'december' as const,
  includeExemption: true
};

describe('compareEtfVsCgt', () => {
  it('rates per period: 33% to 6 Oct, 31% provisional after', () => {
    expect(cgtRateForPeriod('jan-oct6')).toBe(0.33);
    expect(cgtRateForPeriod('oct7-nov')).toBe(0.31);
    expect(cgtRateForPeriod('december')).toBe(0.31);
    expect(ETF_CGT_PERIODS).toHaveLength(3);
  });
  it('€10,000 at 31%: ETF €3,800 vs CGT €2,706.30 (matches site illustration), €1,093.70 less', () => {
    const r = compareEtfVsCgt(base);
    expect(r.etf.tax).toBe(3800);
    expect(r.etf.effectiveRate).toBeCloseTo(0.38, 9);
    expect(r.cgt.taxable).toBe(8730);
    expect(r.cgt.tax).toBe(2706.3);
    expect(r.cgt.provisional).toBe(true);
    expect(r.difference).toBe(1093.7);
    expect(r.cgt.net).toBe(7293.7);
    expect(r.etf.net).toBe(6200);
  });
  it('€10,000 at 33%: CGT €2,880.90', () => {
    const r = compareEtfVsCgt({ ...base, period: 'jan-oct6' });
    expect(r.cgt.tax).toBe(2880.9);
    expect(r.cgt.provisional).toBe(false);
    expect(r.difference).toBe(919.1);
  });
  it('exemption toggle: CGT only, ETF never gets one', () => {
    const off = compareEtfVsCgt({ ...base, includeExemption: false });
    expect(off.cgt.tax).toBe(3100);
    expect(off.etf.exemption).toBe(0);
    expect(off.etf.tax).toBe(3800);
  });
  it('gain up to €1,270: €0 CGT while ETF still owes 38%', () => {
    const r = compareEtfVsCgt({ ...base, gain: 1270 });
    expect(r.cgt.tax).toBe(0);
    expect(r.etf.tax).toBe(482.6);
  });
  it('losses reduce CGT only, never exit tax; surplus is left over', () => {
    const r = compareEtfVsCgt({ ...base, losses: 3000 });
    expect(r.cgt.lossesUsed).toBe(3000);
    expect(r.cgt.taxable).toBe(5730);
    expect(r.cgt.tax).toBe(1776.3);
    expect(r.etf.tax).toBe(3800);
    expect(r.etf.lossesUsed).toBe(0);
    const big = compareEtfVsCgt({ ...base, losses: 15000 });
    expect(big.cgt.tax).toBe(0);
    expect(big.cgt.lossesLeft).toBe(5000);
    expect(big.etf.tax).toBe(3800);
  });
  it('zero and negative gains: no tax, no NaN', () => {
    for (const gain of [0, -500, NaN]) {
      const r = compareEtfVsCgt({ ...base, gain });
      expect(r.etf.tax).toBe(0);
      expect(r.cgt.tax).toBe(0);
      expect(r.etf.effectiveRate).toBe(0);
      expect(r.difference).toBe(0);
    }
  });
  it('payment wording: December → 31 Jan 2027 / Fri 29 Jan; Jan–Nov → 15 Dec passed', () => {
    expect(paymentNote('december')).toContain('31 January 2027');
    expect(paymentNote('december')).toContain('Friday 29 January 2027');
    expect(paymentNote('oct7-nov')).toContain('That date has passed');
    expect(paymentNote('jan-oct6')).not.toMatch(/Pay by 15 December 2026/);
  });
});

describe('EtfVsCgtComparisonHelper SSR', () => {
  const html = renderToStaticMarkup(
    React.createElement(EtfVsCgtComparisonHelper)
  );
  it('renders both cards with default December figures', () => {
    expect(html).toContain('UCITS ETF (Exit Tax 38%)');
    expect(html).toContain('Direct shares (CGT 31% provisional)');
    expect(html).toContain('€3,800.00');
    expect(html).toContain('€2,706.30');
    expect(html).toContain('€1,093.70 less tax');
    expect(html).toContain('Friday 29 January 2027');
    expect(html).toContain('Estimate only, not tax advice');
  });
  it('guardrails: no personal names, no ACCA/accountant claims, no stale pay-by line', () => {
    expect(html).not.toMatch(
      /Aleks|Aleksander|Canchaya|McAllen|ACCA|accountant/i
    );
    expect(html).not.toContain('Pay by 15 December 2026');
  });
  it('is mounted on /exit-tax-ireland', () => {
    const page = readFileSync(
      join(__dirname, '..', '..', 'app/exit-tax-ireland/page.tsx'),
      'utf8'
    );
    expect(page).toContain(
      "import EtfVsCgtComparisonHelper from './EtfVsCgtComparisonHelper'"
    );
    expect(page).toContain('<EtfVsCgtComparisonHelper />');
  });
});
