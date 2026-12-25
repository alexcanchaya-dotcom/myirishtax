/**
 * Edge-case coverage for Budget 2027 PAYE/USC/PRSI, CGT 31% vs 33%, exit tax 38% vs 35%,
 * and the Irish Investment Account comparison. Calls the engines already exported on main.
 * new version
 */
import fs from 'fs';
import path from 'path';
import { calculateNetIncome, calculateUSC } from '@/lib/taxEngine';
import { getTaxYearConfig } from '@/lib/config/taxYearConfig';
import {
  calculateTaxInsightSnapshot,
  compareBudget2027Insight,
  VERIFIED_TAX_THRESHOLDS,
} from '@/lib/taxInsights';
import { compareYears } from '@/lib/budget/compareYears';
import {
  CGT_ANNUAL_EXEMPTION,
  calculateCgt,
  cgtRateForDay,
  type CgtInput,
} from '@/lib/capitalGainsTax';
import { calculateLossCarryForward } from '@/lib/cgtLossCarryForward';
import { ANNUAL_EXEMPTION, calculateSpouseCgt } from '@/lib/cgtSpouseHelper';
import { calculateDecemberSplit } from '@/lib/cgtDecemberSplitHelper';
import { EXIT_TAX, exitTaxOn } from '@/lib/exitTax';
import { IRISH_SIA_RULES, compareIrishIsaWrappers } from '@/lib/irishIsa';
import {
  CGT_RATE_BEFORE_7_OCT_2026,
  CGT_RATE_FROM_7_OCT_2026,
} from '@/lib/taxEngine/cgtRate';

const cgtBase = (over: Partial<CgtInput>): CgtInput => ({
  disposalDate: '2026-11-01',
  proceeds: 0,
  acquisitionCost: 0,
  enhancementExpenditure: 0,
  acquisitionCosts: 0,
  disposalCosts: 0,
  otherGains: 0,
  otherLosses: 0,
  lossesBroughtForward: 0,
  ...over,
});

function supported(result: ReturnType<typeof calculateCgt>) {
  if (!result.supported) throw new Error('expected a supported CGT result');
  return result;
}

describe('2026 vs 2027 PAYE / USC / PRSI edge cases (new version)', () => {
  it('zero income produces zero tax and zero net pay in both years', () => {
    for (const taxYear of [2026, 2027] as const) {
      const r = calculateNetIncome({
        income: 0,
        period: 'annual',
        maritalStatus: 'single',
        taxYear,
      });
      expect(r.payeAfterCredits).toBe(0);
      expect(r.uscTotal).toBe(0);
      expect(r.prsi).toBe(0);
      expect(r.totalTax).toBe(0);
      expect(r.netAnnual).toBe(0);
    }
  });

  it('charges no USC at or below the €13,000 exemption, and charges USC just above it', () => {
    for (const taxYear of [2026, 2027] as const) {
      const config = getTaxYearConfig(taxYear);
      expect(config.uscExemptionThreshold).toBe(13000);
      expect(calculateUSC(0, config).every((b) => b.amount === 0)).toBe(true);
      expect(calculateUSC(13000, config).reduce((s, b) => s + b.amount, 0)).toBe(0);
      const justOver = calculateUSC(13001, config).reduce((s, b) => s + b.amount, 0);
      expect(justOver).toBeGreaterThan(0);

      const at = calculateNetIncome({ income: 13000, period: 'annual', maritalStatus: 'single', taxYear });
      const over = calculateNetIncome({ income: 13001, period: 'annual', maritalStatus: 'single', taxYear });
      expect(at.uscTotal).toBe(0);
      expect(over.uscTotal).toBeGreaterThan(0);
    }
  });

  it('keeps single PAYE inside the standard-rate band at the exact cut-off and charges 40% on the next euro', () => {
    const cases = [
      { year: 2026 as const, cut: VERIFIED_TAX_THRESHOLDS.singleBand2026 },
      { year: 2027 as const, cut: VERIFIED_TAX_THRESHOLDS.singleBand2027 },
    ];
    expect(VERIFIED_TAX_THRESHOLDS.singleBand2026).toBe(44000);
    expect(VERIFIED_TAX_THRESHOLDS.singleBand2027).toBe(46500);
    for (const { year, cut } of cases) {
      const at = calculateNetIncome({ income: cut, period: 'annual', maritalStatus: 'single', taxYear: year });
      const over = calculateNetIncome({ income: cut + 1, period: 'annual', maritalStatus: 'single', taxYear: year });
      expect(at.paye.every((b) => b.rate === 0.2 || b.amount === 0)).toBe(true);
      expect(at.payeBeforeCredits).toBeCloseTo(cut * 0.2, 6);
      const higher = over.paye.filter((b) => b.rate === 0.4);
      expect(higher.length).toBeGreaterThan(0);
      expect(higher.reduce((s, b) => s + b.amount, 0)).toBeCloseTo(0.4, 6);
    }
  });

  it('keeps married one-earner PAYE inside the standard-rate band at the exact cut-off', () => {
    const cases = [
      { year: 2026 as const, cut: VERIFIED_TAX_THRESHOLDS.marriedOneBand2026 },
      { year: 2027 as const, cut: VERIFIED_TAX_THRESHOLDS.marriedOneBand2027 },
    ];
    expect(VERIFIED_TAX_THRESHOLDS.marriedOneBand2026).toBe(53000);
    expect(VERIFIED_TAX_THRESHOLDS.marriedOneBand2027).toBe(55500);
    for (const { year, cut } of cases) {
      const at = calculateNetIncome({ income: cut, period: 'annual', maritalStatus: 'married', taxYear: year });
      const over = calculateNetIncome({ income: cut + 1, period: 'annual', maritalStatus: 'married', taxYear: year });
      expect(at.payeBeforeCredits).toBeCloseTo(cut * 0.2, 6);
      expect(at.paye.every((b) => b.rate === 0.2 || b.amount === 0)).toBe(true);
      expect(over.paye.some((b) => b.rate === 0.4 && b.amount > 0)).toBe(true);
    }
  });

  it('charges no Class A PRSI at or below the €352 weekly nil band', () => {
    const annualNil = 352 * 52;
    for (const taxYear of [2026, 2027] as const) {
      const nil = calculateNetIncome({ income: annualNil, period: 'annual', maritalStatus: 'single', taxYear });
      const above = calculateNetIncome({ income: annualNil + 52, period: 'annual', maritalStatus: 'single', taxYear });
      expect(nil.prsi).toBe(0);
      expect(above.prsi).toBeGreaterThan(0);
    }
  });

  it('keeps a high earner marginal rate at or above the effective rate, and effective rate non-decreasing', () => {
    for (const year of [2026, 2027] as const) {
      for (const profile of ['single', 'married-one'] as const) {
        let prevEffective = -1;
        for (const income of [80000, 100000, 125000, 150000, 200000]) {
          const snap = calculateTaxInsightSnapshot({ income, profile, taxYear: year });
          expect(snap.marginalRatePct).toBeGreaterThanOrEqual(snap.effectiveRatePct - 1e-9);
          expect(snap.effectiveRatePct).toBeGreaterThanOrEqual(prevEffective - 1e-9);
          expect(snap.netAnnual).toBeLessThan(snap.grossIncome);
          prevEffective = snap.effectiveRatePct;
        }
      }
    }
  });

  it('matches the 2027 vs 2026 net-pay delta from both comparison helpers', () => {
    for (const income of [0, 13000, 30000, 45000, 60000, 100000]) {
      const insight = compareBudget2027Insight({ income, profile: 'single' });
      expect(insight.takeHomeDiffAnnual).toBeCloseTo(insight.y2027.netAnnual - insight.y2026.netAnnual, 6);
      expect(insight.y2026.netAnnual).toBeCloseTo(
        calculateNetIncome({ income, period: 'annual', maritalStatus: 'single', taxYear: 2026 }).netAnnual,
        6,
      );
      expect(insight.y2027.netAnnual).toBeCloseTo(
        calculateNetIncome({ income, period: 'annual', maritalStatus: 'single', taxYear: 2027 }).netAnnual,
        6,
      );

      const years = compareYears({ income, household: 'single' }, 2026, 2027);
      expect(years.diff.year).toBeCloseTo(years.after.takeHome - years.before.takeHome, 6);
      expect(years.diff.year).toBeCloseTo(insight.takeHomeDiffAnnual, 6);
      expect(years.diff.month).toBeCloseTo(years.diff.year / 12, 6);
      expect(years.diff.week).toBeCloseTo(years.diff.year / 52, 6);
    }
  });
});

describe('CGT 31% from 7 Oct 2026 vs 33% up to 6 Oct 2026 (new version)', () => {
  it('charges €0 when the gain is below the €1,270 annual exemption', () => {
    const r = supported(calculateCgt(cgtBase({ proceeds: 1269, disposalDate: '2026-11-01' })));
    expect(r.thisGain).toBe(1269);
    expect(r.exemptionUsed).toBe(1269);
    expect(r.taxableGain).toBe(0);
    expect(r.cgtDue).toBe(0);
  });

  it('charges €0 when the gain is exactly €1,270', () => {
    expect(CGT_ANNUAL_EXEMPTION).toBe(1270);
    const r = supported(calculateCgt(cgtBase({ proceeds: 1270, disposalDate: '2026-12-15' })));
    expect(r.exemptionUsed).toBe(1270);
    expect(r.taxableGain).toBe(0);
    expect(r.cgtDue).toBe(0);
  });

  it('taxes only the €1 above the €1,270 exemption', () => {
    const later = supported(calculateCgt(cgtBase({ proceeds: 1271, disposalDate: '2026-10-07' })));
    expect(later.rate).toBe(CGT_RATE_FROM_7_OCT_2026);
    expect(later.taxableGain).toBe(1);
    expect(later.cgtDue).toBeCloseTo(0.31, 6);

    const earlier = supported(calculateCgt(cgtBase({ proceeds: 1271, disposalDate: '2026-10-06' })));
    expect(earlier.rate).toBe(CGT_RATE_BEFORE_7_OCT_2026);
    expect(earlier.taxableGain).toBe(1);
    expect(earlier.cgtDue).toBeCloseTo(0.33, 6);
  });

  it('switches rate on 7 October 2026 and compares 31% with 33% on the same taxable gain', () => {
    expect(cgtRateForDay('2026-10-06')).toBe(0.33);
    expect(cgtRateForDay('2026-10-07')).toBe(0.31);

    const before = supported(calculateCgt(cgtBase({ proceeds: 10000, disposalDate: '2026-10-06' })));
    const after = supported(calculateCgt(cgtBase({ proceeds: 10000, disposalDate: '2026-10-07' })));
    expect(before.rate).toBe(0.33);
    expect(after.rate).toBe(0.31);
    expect(before.taxableGain).toBe(10000 - 1270);
    expect(after.taxableGain).toBe(before.taxableGain);
    expect(before.cgtDue).toBeCloseTo(before.taxableGain * 0.33, 6);
    expect(after.cgtDue).toBeCloseTo(after.taxableGain * 0.31, 6);
    expect(after.cgtDueAt33).toBeCloseTo(before.cgtDue, 6);
    expect(after.cgtDue).toBeLessThan(before.cgtDue);

    const split = calculateDecemberSplit({ janNovNetGains: 0, decemberNetGains: 10000 });
    expect(split.decemberTaxableGain).toBe(8730);
    expect(split.cgtDueAt31).toBeCloseTo(8730 * 0.31, 6);
    expect(split.cgtDueAt33).toBeCloseTo(8730 * 0.33, 6);
    expect(split.rateDifference).toBeCloseTo(split.cgtDueAt33 - split.cgtDueAt31, 6);
  });

  it('lets a prior-year loss wipe out the gain and carries the unused excess forward', () => {
    const wiped = calculateLossCarryForward({
      gains: 5000,
      currentLosses: 0,
      broughtForward: 5000,
      period: 'december',
    });
    expect(wiped.afterBroughtForward).toBe(0);
    expect(wiped.cgtDue).toBe(0);
    expect(wiped.totalCarriedForward).toBe(0);

    const excess = calculateLossCarryForward({
      gains: 4000,
      currentLosses: 0,
      broughtForward: 6500,
      period: 'oct7-nov',
    });
    expect(excess.broughtForwardUsed).toBe(4000);
    expect(excess.taxableGain).toBe(0);
    expect(excess.cgtDue).toBe(0);
    expect(excess.totalCarriedForward).toBe(2500);
    expect(excess.rate).toBe(0.31);

    const viaEngine = supported(
      calculateCgt(cgtBase({ proceeds: 4000, lossesBroughtForward: 6500, disposalDate: '2026-06-01' })),
    );
    expect(viaEngine.cgtDue).toBe(0);
    expect(viaEngine.lossesCarriedForward).toBe(2500);
    expect(viaEngine.rate).toBe(0.33);
  });

  it('gives each spouse a non-transferable €1,270 exemption', () => {
    expect(ANNUAL_EXEMPTION).toBe(1270);
    const oneSpouseOnly = calculateSpouseCgt({
      spouse1: { gain: 10000, loss: 0 },
      spouse2: { gain: 0, loss: 0 },
      period: 'december',
      transferLosses: true,
    });
    expect(oneSpouseOnly.spouse1.exemptionUsed).toBe(1270);
    expect(oneSpouseOnly.spouse2.exemptionUsed).toBe(0);
    expect(oneSpouseOnly.spouse2.exemptionUnused).toBe(1270);
    expect(oneSpouseOnly.combinedExemption).toBe(1270);
    expect(oneSpouseOnly.spouse1.taxable).toBe(8730);
    expect(oneSpouseOnly.combinedCgt).toBeCloseTo(8730 * 0.31, 6);

    const both = calculateSpouseCgt({
      spouse1: { gain: 5000, loss: 0 },
      spouse2: { gain: 5000, loss: 0 },
      period: 'jan-oct6',
      transferLosses: false,
    });
    expect(both.spouse1.exemptionUsed).toBe(1270);
    expect(both.spouse2.exemptionUsed).toBe(1270);
    expect(both.combinedExemption).toBe(2540);
    expect(both.rate).toBe(0.33);
    expect(both.combinedCgt).toBeCloseTo((5000 - 1270) * 2 * 0.33, 6);
  });
});

describe('Exit tax 38% (2026) vs 35% (from 1 Jan 2027) and Irish ISA comparison (new version)', () => {
  it('charges €0 exit tax on a zero or negative gain, with no €1,270 CGT exemption applied', () => {
    expect(exitTaxOn(0, EXIT_TAX.current.rate)).toBe(0);
    expect(exitTaxOn(-500, EXIT_TAX.current.rate)).toBe(0);
    expect(exitTaxOn(-1, EXIT_TAX.announced.rate)).toBe(0);
    // A €1,000 ETF gain is taxed in full: exit tax has no €1,270 annual exemption.
    expect(exitTaxOn(1000, 0.38)).toBeCloseTo(380, 6);
    expect(exitTaxOn(1000, 0.38)).not.toBeCloseTo((1000 - 1270) * 0.38, 6);
  });

  it('computes the 38% vs 35% exit-tax delta from the exported rates', () => {
    expect(EXIT_TAX.current.rate).toBe(0.38);
    expect(EXIT_TAX.announced.rate).toBe(0.35);
    expect(EXIT_TAX.announced.startDate).toBe('1 January 2027');
    for (const gain of [1000, 5000, 10000, 25000]) {
      const now = exitTaxOn(gain, EXIT_TAX.current.rate);
      const later = exitTaxOn(gain, EXIT_TAX.announced.rate);
      expect(now - later).toBeCloseTo(gain * 0.03, 6);
      expect(later).toBeLessThan(now);
    }
  });

  it('keeps the Investment Account at 0% around the €50,000 threshold when the return is zero, and caps €12,000 a year', () => {
    expect(IRISH_SIA_RULES.taxFreeThreshold).toBe(50000);
    expect(IRISH_SIA_RULES.annualContributionCap).toBe(12000);
    expect(IRISH_SIA_RULES.launchDate).toBe('1 July 2027');

    const base = {
      annualContribution: 0,
      years: 1,
      annualReturnPct: 0,
      etfExitTaxRate: 0.35,
      cgtRate: 0.31,
      includeCgtExemption: true,
    };

    const underCap = compareIrishIsaWrappers({ ...base, initialAmount: 12000 });
    expect(underCap.cappedByAnnualLimit).toBe(false);
    expect(underCap.effectiveInitialAmount).toBe(12000);
    expect(underCap.sia.totalTaxPaid).toBe(0);

    const overCap = compareIrishIsaWrappers({ ...base, initialAmount: 12001 });
    expect(overCap.cappedByAnnualLimit).toBe(true);
    expect(overCap.effectiveInitialAmount).toBe(12000);

    // A single year cannot hold €50,000 because of the €12,000 cap.
    // With a €12,000 first-year deposit and a 0% return, the average value in year 8 is
    // €12,000 + 7 × the annual contribution. Contributions of €37,999/7, €38,000/7
    // and €38,001/7 put that average on €49,999, €50,000 and €50,001.
    const boundary = (annualContribution: number) =>
      compareIrishIsaWrappers({
        initialAmount: 12000,
        annualContribution,
        years: 8,
        annualReturnPct: 0,
        etfExitTaxRate: 0.35,
        cgtRate: 0.31,
        includeCgtExemption: false,
      });

    const below = boundary(37999 / 7);
    const at = boundary(38000 / 7);
    const above = boundary(38001 / 7);
    expect(below.sia.totalTaxPaid).toBe(0);
    expect(at.sia.totalTaxPaid).toBe(0);
    expect(above.sia.totalTaxPaid).toBeCloseTo(1 * IRISH_SIA_RULES.annualFlatRateAboveThreshold, 6);
    expect(above.sia.firstYearAboveThreshold).toBe(8);

    for (const amount of [49999, 50000, 50001]) {
      const capped = compareIrishIsaWrappers({ ...base, initialAmount: amount });
      expect(capped.cappedByAnnualLimit).toBe(true);
      expect(capped.effectiveInitialAmount).toBe(IRISH_SIA_RULES.annualContributionCap);
      expect(capped.sia.totalTaxPaid).toBe(0);
    }
  });
});

describe('guardrails on this edge-case suite (new version)', () => {
  it('contains no personal names, phone numbers, or professional-review claims', () => {
    const src = fs.readFileSync(path.join(__dirname, 'budget2027CgtExitTaxEdgeCases-new-version.test.ts'), 'utf8');
    const banned = [
      ['Al', 'eks'].join(''),
      ['Can', 'chaya'].join(''),
      ['Mc', 'Allen'].join(''),
      ['+', '353'].join(''),
      ['AC', 'CA'].join(''),
      ['account', 'ant'].join(''),
      ['clinic', 'ian'].join(''),
    ];
    const lower = src.toLowerCase();
    for (const token of banned) {
      expect(lower.includes(token.toLowerCase())).toBe(false);
    }
  });
});
