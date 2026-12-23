import fs from 'fs';
import path from 'path';
import {
  calculateCgt,
  CGT_ANNUAL_EXEMPTION,
  CGT_BILL_STATUS,
  cgtPaymentDeadline,
  cgtRateForDay,
  cgtReturnDeadline,
  type CgtInput,
} from '@/lib/capitalGainsTax';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

const base: CgtInput = {
  disposalDate: '2025-07-15',
  proceeds: 0,
  acquisitionCost: 0,
  enhancementExpenditure: 0,
  acquisitionCosts: 0,
  disposalCosts: 0,
  otherGains: 0,
  otherLosses: 0,
  lossesBroughtForward: 0,
};
const ok = (i: Partial<CgtInput>) => {
  const r = calculateCgt({ ...base, ...i });
  if (!r.supported) throw new Error('unsupported');
  return r;
};

describe('CGT rate by disposal date', () => {
  it('33% from 6 Dec 2012 to 6 Oct 2026, 31% from 7 Oct 2026', () => {
    expect(cgtRateForDay('2012-12-06')).toBe(0.33);
    expect(cgtRateForDay('2025-12-31')).toBe(0.33);
    expect(cgtRateForDay('2026-10-06')).toBe(0.33);
    expect(cgtRateForDay('2026-10-07')).toBe(0.31);
    expect(cgtRateForDay('2027-02-01')).toBe(0.31);
  });

  it('does not guess for dates before 6 Dec 2012 or for bad dates', () => {
    expect(cgtRateForDay('2012-12-05')).toBeNull();
    expect(calculateCgt({ ...base, disposalDate: '2012-12-05' })).toEqual({ supported: false, reason: 'before-2012' });
    expect(calculateCgt({ ...base, disposalDate: '' })).toEqual({ supported: false, reason: 'bad-date' });
    expect(calculateCgt({ ...base, disposalDate: '2026-02-31x' })).toEqual({ supported: false, reason: 'bad-date' });
  });

  it('31% is enacted (not provisional) after the Finance (No. 2) Act 2026; 33% is not provisional', () => {
    const r = ok({ disposalDate: '2026-11-20', proceeds: 11_270 });
    expect(r.rate).toBe(0.31);
    expect(r.provisional).toBe(false);
    expect(r.taxableGain).toBe(10_000);
    expect(r.cgtDue).toBe(3_100);
    expect(r.cgtDueAt33).toBe(3_300);
    const old = ok({ disposalDate: '2026-10-06', proceeds: 11_270 });
    expect(old.provisional).toBe(false);
    expect(old.cgtDueAt33).toBeNull();
  });
});

describe('CGT payment and return deadlines (Revenue: when and how do you pay and file CGT)', () => {
  it('1 Jan to 30 Nov: pay by 15 December the same year', () => {
    expect(cgtPaymentDeadline('2025-01-01')).toBe('2025-12-15');
    expect(cgtPaymentDeadline('2025-07-15')).toBe('2025-12-15');
    expect(cgtPaymentDeadline('2026-11-30')).toBe('2026-12-15');
  });
  it('1 Dec to 31 Dec: pay by 31 January of the next year (not 15 January)', () => {
    expect(cgtPaymentDeadline('2026-12-01')).toBe('2027-01-31');
    expect(cgtPaymentDeadline('2026-12-31')).toBe('2027-01-31');
  });
  it('return by 31 October of the following year', () => {
    expect(cgtReturnDeadline('2025-07-15')).toBe('2026-10-31');
    expect(cgtReturnDeadline('2026-12-20')).toBe('2027-10-31');
  });
});

describe('Revenue "How to calculate CGT": worked examples', () => {
  it('Example 1 (Mary): €380,000 sale of a 2003 house, 33% → €79,873.20', () => {
    const r = ok({
      disposalDate: '2025-07-15',
      proceeds: 380_000,
      acquisitionCost: 130_000,
      acquisitionCosts: 300,
      disposalCosts: 5_280 + 1_110,
    });
    expect(r.thisGain).toBe(243_310);
    expect(r.exemptionUsed).toBe(1_270);
    expect(r.taxableGain).toBe(242_040);
    expect(r.rate).toBe(0.33);
    expect(r.cgtDue).toBe(79_873.2);
    expect(r.paymentDeadline).toBe('2025-12-15');
    expect(r.returnDeadline).toBe('2026-10-31');
  });

  it('Example 2 (John): painting gifted, market value €10,050 less €6,000 = €4,050 → €917.40', () => {
    const r = ok({ disposalDate: '2025-07-17', proceeds: 10_050, acquisitionCost: 6_000 });
    expect(r.thisGain).toBe(4_050);
    expect(r.taxableGain).toBe(2_780);
    expect(r.cgtDue).toBe(917.4);
    expect(r.paymentDeadline).toBe('2025-12-15');
  });
});

describe('Revenue "If you make a loss" and TDM Part 19-02-05: losses', () => {
  it('Revenue loss Example 1 (John): €16,000 gain less €15,000 loss = €1,000, under the exemption, no CGT', () => {
    const r = ok({ disposalDate: '2024-06-01', proceeds: 16_000, otherLosses: 15_000 });
    expect(r.afterCurrentYearLosses).toBe(1_000);
    expect(r.taxableGain).toBe(0);
    expect(r.cgtDue).toBe(0);
  });

  it('Revenue loss Example 2 (individual side): €10,000 gain less €30,000 loss leaves a €20,000 net loss', () => {
    const r = ok({ disposalDate: '2024-06-01', proceeds: 10_000, otherLosses: 30_000 });
    expect(r.cgtDue).toBe(0);
    expect(r.lossesCarriedForward).toBe(20_000);
  });

  it('TDM Example 3: €96,270 gains, €50,000 current loss, €25,000 prior loss, then €1,270 exemption → €20,000 at 33% = €6,600', () => {
    const r = ok({
      disposalDate: '2024-09-01',
      proceeds: 80_000,
      otherGains: 16_270,
      otherLosses: 50_000,
      lossesBroughtForward: 25_000,
    });
    expect(r.aggregateGains).toBe(96_270);
    expect(r.afterCurrentYearLosses).toBe(46_270);
    expect(r.broughtForwardUsed).toBe(25_000);
    expect(r.afterBroughtForward).toBe(21_270);
    expect(r.exemptionUsed).toBe(1_270);
    expect(r.taxableGain).toBe(20_000);
    expect(r.cgtDue).toBe(6_600);
    expect(r.lossesCarriedForward).toBe(0);
  });

  it('TDM Example 4: only €10,000 of the earlier loss is left → €35,000 at 33% = €11,550', () => {
    const r = ok({
      disposalDate: '2024-09-01',
      proceeds: 80_000,
      otherGains: 16_270,
      otherLosses: 50_000,
      lossesBroughtForward: 10_000,
    });
    expect(r.afterBroughtForward).toBe(36_270);
    expect(r.taxableGain).toBe(35_000);
    expect(r.cgtDue).toBe(11_550);
  });

  it('TDM Example 5: €96,270 gains and a €150,000 loss → no CGT and €53,730 carried forward', () => {
    const r = ok({ disposalDate: '2024-09-01', proceeds: 80_000, otherGains: 16_270, otherLosses: 150_000 });
    expect(r.cgtDue).toBe(0);
    expect(r.exemptionUsed).toBe(0);
    expect(r.lossesCarriedForward).toBe(53_730);
  });

  it('a loss on this disposal counts as a current-year loss, and earlier losses are kept when there is no gain', () => {
    const r = ok({ proceeds: 5_000, acquisitionCost: 9_000, lossesBroughtForward: 2_000 });
    expect(r.thisGain).toBe(-4_000);
    expect(r.currentYearLosses).toBe(4_000);
    expect(r.cgtDue).toBe(0);
    expect(r.broughtForwardUsed).toBe(0);
    expect(r.lossesCarriedForward).toBe(6_000);
  });

  it('earlier losses come off before the exemption, so unused exemption is not carried forward', () => {
    const r = ok({ proceeds: 3_000, lossesBroughtForward: 1_500 });
    expect(r.broughtForwardUsed).toBe(1_500);
    expect(r.exemptionUsed).toBe(1_270);
    expect(r.taxableGain).toBe(230);
    expect(r.cgtDue).toBe(75.9);
    expect(r.lossesCarriedForward).toBe(0);
  });
});

describe('CGT edge cases', () => {
  it('€1,270 exemption per person; gains at or under it are not taxed', () => {
    expect(CGT_ANNUAL_EXEMPTION).toBe(1_270);
    const r = ok({ proceeds: 1_270 });
    expect(r.taxableGain).toBe(0);
    expect(r.cgtDue).toBe(0);
    expect(ok({ proceeds: 1_270.01 }).taxableGain).toBe(0.01);
  });

  it('enhancement expenditure and both sets of costs reduce the gain; blank, negative and NaN inputs count as nil', () => {
    const r = ok({
      proceeds: 100_000,
      acquisitionCost: 50_000,
      enhancementExpenditure: 10_000,
      acquisitionCosts: 1_000,
      disposalCosts: 2_000,
    });
    expect(r.thisGain).toBe(37_000);
    const odd = ok({ proceeds: 5_000, acquisitionCost: Number.NaN, enhancementExpenditure: -10, otherGains: -50 });
    expect(odd.thisGain).toBe(5_000);
    expect(odd.aggregateGains).toBe(5_000);
  });

  it('a December disposal is paid by 31 January and uses the 31% rate when after 7 Oct 2026', () => {
    const r = ok({ disposalDate: '2026-12-20', proceeds: 51_270 });
    expect(r.rate).toBe(0.31);
    expect(r.cgtDue).toBe(15_500);
    expect(r.paymentDeadline).toBe('2027-01-31');
    expect(r.returnDeadline).toBe('2027-10-31');
  });
});

describe('CGT page wiring and wording', () => {
  const client = read('app/capital-gains-tax-calculator/CapitalGainsTaxClient.tsx');
  const page = read('app/capital-gains-tax-calculator/page.tsx');
  const lib = read('lib/capitalGainsTax.ts');

  it('is in the sitemap, phone menu, footer and related calculators, with canonical metadata and aria-live', () => {
    expect(read('app/sitemap.ts')).toContain("'/capital-gains-tax-calculator'");
    expect(read('components/NavBar.tsx')).toContain("href: '/capital-gains-tax-calculator'");
    expect(read('app/layout.tsx')).toContain('href="/capital-gains-tax-calculator"');
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/capital-gains-tax-calculator'");
    expect(page).toContain("path: '/capital-gains-tax-calculator'");
    expect(client).toContain('aria-live="polite"');
    expect(client).toContain('<RelatedCalculators current="capital-gains-tax" />');
  });

  it('says 31% is law under the Finance (No. 2) Act 2026 and drops the not-law-yet wording', () => {
    expect(client).toContain('Financial Resolution No. 3');
    expect(client).toContain('enacted by the Finance (No. 2) Act 2026 (No. 46 of 2026), signed into law on 22 December 2026');
    expect(client).not.toContain('It is not law yet.');
    expect(client).not.toContain('That rate is provisional for now.');
    expect(CGT_BILL_STATUS.enacted).toBe(true);
    expect(CGT_BILL_STATUS.source).toBe('https://president.ie/en/the-president/2026-legislation');
    expect(CGT_BILL_STATUS.billSource).toBe('https://www.oireachtas.ie/en/bills/bill/2026/98/');
    expect(CGT_BILL_STATUS.checkedOn).toBe('23 Dec 2026');
    expect(CGT_BILL_STATUS.summary).toContain('signed into law by the President on 22 December 2026 as the Finance (No. 2) Act 2026 (No. 46 of 2026)');
    expect(`${client}${page}`).not.toMatch(/Bill (has been|was) (enacted|signed)/i);
  });

  it('cites Revenue, states the 31 January December deadline, and has no accountant wording or number inputs', () => {
    expect(client).toContain('revenue.ie/en/gains-gifts-and-inheritance');
    expect(client).toContain('31 January of the next');
    expect(lib).toContain('31 January, not 15 January');
    expect(`${client}${page}${lib}`).not.toMatch(/\bACCA\b|accountant/i);
    expect(client).not.toContain('type="number"');
  });

  it('does not touch the Budget 2027 page', () => {
    expect(client).not.toContain('budget-2027');
  });
});
