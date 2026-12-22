import { calculateNetIncome } from './taxEngine';
import { BUDGET_2027 } from './config/taxYear2027';

export type TaxInsightProfile = 'single' | 'married-one' | 'married-two';

export type TaxInsightYear = 2026 | 2027;

export const PROFILE_META: Record<
  TaxInsightProfile,
  { label: string; shortLabel: string; description: string }
> = {
  single: {
    label: 'Single PAYE',
    shortLabel: 'Single',
    description: 'Single PAYE employee with standard personal and employee tax credits.',
  },
  'married-one': {
    label: 'Married (1 earner)',
    shortLabel: 'Married 1-earner',
    description: 'Married couple or civil partners taxed jointly with one PAYE income.',
  },
  'married-two': {
    label: 'Married (2 earners)',
    shortLabel: 'Married 2-earner',
    description:
      'Married couple or civil partners taxed jointly with two PAYE incomes (table rows assume a 50/50 split of household salary).',
  },
};

export const BUDGET_COMPARISON_SALARIES = [
  30000,
  45000,
  60000,
  80000,
  100000,
  125000,
  150000,
] as const;

export const EFFECTIVE_CURVE_SALARIES = [
  20000,
  25000,
  30000,
  35000,
  40000,
  45000,
  50000,
  60000,
  70000,
  80000,
  90000,
  100000,
  110000,
  125000,
  140000,
  150000,
] as const;

export type TaxInsightInput = {
  /** Gross annual income (or combined household gross for married-two when spouseIncome is omitted). */
  income: number;
  profile: TaxInsightProfile;
  taxYear: TaxInsightYear;
  /** Optional explicit second earner income for married-two. When omitted, married-two splits income 50/50. */
  spouseIncome?: number;
};

export type TaxInsightSnapshot = {
  taxYear: TaxInsightYear;
  profile: TaxInsightProfile;
  primaryIncome: number;
  spouseIncome: number;
  grossIncome: number;
  incomeTax: number;
  usc: number;
  prsi: number;
  totalTax: number;
  netAnnual: number;
  netMonthly: number;
  netWeekly: number;
  effectiveRatePct: number;
  incomeTaxPct: number;
  uscPct: number;
  prsiPct: number;
  takeHomePct: number;
  marginalRatePct: number;
  marginalIncomeTaxPct: number;
  marginalUscPct: number;
  marginalPrsiPct: number;
};

export type Budget2027Comparison = {
  profile: TaxInsightProfile;
  grossIncome: number;
  primaryIncome: number;
  spouseIncome: number;
  y2026: TaxInsightSnapshot;
  y2027: TaxInsightSnapshot;
  takeHomeDiffAnnual: number;
  takeHomeDiffMonthly: number;
  takeHomeDiffWeekly: number;
  incomeTaxDiff: number;
  uscDiff: number;
  prsiDiff: number;
  effectiveRateDiffPct: number;
};

function sanitizeMoney(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return 0;
  return value;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 100) return 100;
  return value;
}

function resolveIncomes(
  income: number,
  profile: TaxInsightProfile,
  spouseIncome?: number,
): { primaryIncome: number; secondIncome: number } {
  const safeIncome = sanitizeMoney(income);
  if (profile === 'married-two') {
    if (spouseIncome !== undefined) {
      return { primaryIncome: safeIncome, secondIncome: sanitizeMoney(spouseIncome) };
    }
    const half = safeIncome / 2;
    return { primaryIncome: half, secondIncome: half };
  }
  return { primaryIncome: safeIncome, secondIncome: 0 };
}

function runEngine(
  primaryIncome: number,
  secondIncome: number,
  profile: TaxInsightProfile,
  taxYear: TaxInsightYear,
) {
  const married = profile !== 'single';
  return calculateNetIncome({
    income: primaryIncome,
    period: 'annual',
    maritalStatus: married ? 'married' : 'single',
    ...(profile === 'married-two' && secondIncome > 0 ? { spouseIncome: secondIncome } : {}),
    taxYear,
  });
}

/**
 * Computes a complete effective + marginal tax snapshot for an Irish PAYE profile
 * directly from the verified 2026 / 2027 tax engine.
 */
export function calculateTaxInsightSnapshot(input: TaxInsightInput): TaxInsightSnapshot {
  const { primaryIncome, secondIncome } = resolveIncomes(
    input.income,
    input.profile,
    input.spouseIncome,
  );
  const grossIncome = primaryIncome + secondIncome;
  const base = runEngine(primaryIncome, secondIncome, input.profile, input.taxYear);

  const incomeTax = base.payeAfterCredits;
  const usc = base.uscTotal;
  const prsi = base.prsi;
  const totalTax = base.totalTax;
  const netAnnual = base.netAnnual;
  const netMonthly = base.netMonthly;
  const netWeekly = base.netWeekly;

  const effectiveRatePct = grossIncome > 0 ? clampPct((base.totalTax / grossIncome) * 100) : 0;
  const incomeTaxPct = grossIncome > 0 ? clampPct((base.payeAfterCredits / grossIncome) * 100) : 0;
  const uscPct = grossIncome > 0 ? clampPct((base.uscTotal / grossIncome) * 100) : 0;
  const prsiPct = grossIncome > 0 ? clampPct((base.prsi / grossIncome) * 100) : 0;
  const takeHomePct = grossIncome > 0 ? clampPct((base.netAnnual / grossIncome) * 100) : 0;

  // Marginal rate on the next €1,000 earned by the primary earner (matches lib/marginalRate.ts).
  const raise = 1000;
  const bumped = runEngine(primaryIncome + raise, secondIncome, input.profile, input.taxYear);
  const marginalIncomeTax = bumped.payeAfterCredits - base.payeAfterCredits;
  const marginalUsc = bumped.uscTotal - base.uscTotal;
  const marginalPrsi = bumped.prsi - base.prsi;
  const marginalTotal = marginalIncomeTax + marginalUsc + marginalPrsi;

  const marginalRatePct = grossIncome > 0 ? clampPct((marginalTotal / raise) * 100) : 0;
  const marginalIncomeTaxPct = grossIncome > 0 ? clampPct((marginalIncomeTax / raise) * 100) : 0;
  const marginalUscPct = grossIncome > 0 ? clampPct((marginalUsc / raise) * 100) : 0;
  const marginalPrsiPct = grossIncome > 0 ? clampPct((marginalPrsi / raise) * 100) : 0;

  return {
    taxYear: input.taxYear,
    profile: input.profile,
    primaryIncome,
    spouseIncome: secondIncome,
    grossIncome,
    incomeTax,
    usc,
    prsi,
    totalTax,
    netAnnual,
    netMonthly,
    netWeekly,
    effectiveRatePct,
    incomeTaxPct,
    uscPct,
    prsiPct,
    takeHomePct,
    marginalRatePct,
    marginalIncomeTaxPct,
    marginalUscPct,
    marginalPrsiPct,
  };
}

/**
 * Compares 2026 vs 2027 take-home pay, tax components and effective rate for a given profile and income.
 */
export function compareBudget2027Insight(input: {
  income: number;
  profile: TaxInsightProfile;
  spouseIncome?: number;
}): Budget2027Comparison {
  const y2026 = calculateTaxInsightSnapshot({ ...input, taxYear: 2026 });
  const y2027 = calculateTaxInsightSnapshot({ ...input, taxYear: 2027 });
  const takeHomeDiffAnnual = y2027.netAnnual - y2026.netAnnual;

  return {
    profile: input.profile,
    grossIncome: y2027.grossIncome,
    primaryIncome: y2027.primaryIncome,
    spouseIncome: y2027.spouseIncome,
    y2026,
    y2027,
    takeHomeDiffAnnual,
    takeHomeDiffMonthly: takeHomeDiffAnnual / 12,
    takeHomeDiffWeekly: takeHomeDiffAnnual / 52,
    incomeTaxDiff: y2027.incomeTax - y2026.incomeTax,
    uscDiff: y2027.usc - y2026.usc,
    prsiDiff: y2027.prsi - y2026.prsi,
    effectiveRateDiffPct: y2027.effectiveRatePct - y2026.effectiveRatePct,
  };
}

/**
 * Year-on-year 2026 vs 2027 impact table across standard Irish salary bands (€30k to €150k).
 */
export function buildBudget2027ImpactTable(profile: TaxInsightProfile): Budget2027Comparison[] {
  return BUDGET_COMPARISON_SALARIES.map((income) => compareBudget2027Insight({ income, profile }));
}

/**
 * Effective vs marginal tax rate curve across €20k to €150k for a given profile and tax year.
 */
export function buildEffectiveVsMarginalCurve(
  profile: TaxInsightProfile,
  taxYear: TaxInsightYear,
): TaxInsightSnapshot[] {
  return EFFECTIVE_CURVE_SALARIES.map((income) =>
    calculateTaxInsightSnapshot({ income, profile, taxYear }),
  );
}

/**
 * Key verified 2026 & 2027 thresholds surfaced in plain-English insights, read from config.
 */
export const VERIFIED_TAX_THRESHOLDS = {
  singleBand2026: 44000,
  singleBand2027: BUDGET_2027.incomeTax.bandSingle ?? 46500,
  marriedOneBand2026: 53000,
  marriedOneBand2027: BUDGET_2027.incomeTax.bandMarriedOneEarner ?? 55500,
  marriedTwoIncrease2026: 35000,
  marriedTwoIncrease2027: BUDGET_2027.incomeTax.twoEarnerMaxIncrease ?? 37500,
  uscTopBandStart: 70044,
  prsiRate2027Jan: BUDGET_2027.prsi.rateFrom1Jan ?? 0.0435,
  prsiRate2027Oct: BUDGET_2027.prsi.rateAfterChange ?? 0.045,
} as const;
