import { EXIT_TAX } from '@/lib/exitTax';

/**
 * Official parameters for Ireland's new Investment Account (Savings and Investment Account / "Irish ISA")
 * as published by the Department of Finance:
 * - Roadmap for the Taxation of Retail Investment (31 August 2026)
 * - Budget 2027 (6 October 2026)
 * - Finance (No. 2) Bill 2026 (Bill 98 of 2026, published 19 October 2026;
 *   passed Dáil Éireann 25 November 2026; completed Seanad Fourth Stage 8 December 2026;
 *   signed into law by the President on 22 December 2026 as the Finance (No. 2) Act 2026, No. 46 of 2026).
 * The account itself is NOT available yet: qualifying providers can offer it from 1 July 2027.
 */
export const IRISH_SIA_RULES = {
  officialName: 'Investment Account',
  launchDate: '1 July 2027',
  billName: 'Finance (No. 2) Act 2026 (No. 46 of 2026)',
  statusAsOf: '23 December 2026',
  enacted: true, // legislation signed 22 Dec 2026; account launches 1 July 2027
  available: false,
  annualContributionCap: 12_000,
  taxFreeThreshold: 50_000,
  annualFlatRateAboveThreshold: 0.01,
  accountsPerPersonAtLaunch: 1,
  minAge: 18,
  cgtAnnualExemption: 1_270,
  cgtRateFromOct2026: 0.31,
  cgtRatePreOct2026: 0.33,
  dirtRate: 0.33,
  etfExitTax2026: EXIT_TAX.current.rate, // 0.38
  etfExitTax2027Bill: EXIT_TAX.announced.rate, // 0.35
  deemedDisposalYears: EXIT_TAX.deemedDisposalYears, // 8
} as const;

export interface IrishIsaCompareInput {
  /** Contribution in year 1 (lump sum / first-year deposit, €). */
  initialAmount: number;
  /** Ongoing annual contribution in years 2..N (€). */
  annualContribution: number;
  /** Investment horizon in whole years (clamped to 1..20). */
  years: number;
  /** Expected annual return as a percentage, e.g. 6 for 6% (clamped to 0..15). */
  annualReturnPct: number;
  /** Exit tax rate for the outside-account ETF benchmark (0.35 or 0.38). */
  etfExitTaxRate: number;
  /** CGT rate for the outside-account direct shares benchmark (0.31 or 0.33). */
  cgtRate: number;
  /** Whether to apply the €1,270 annual CGT personal exemption on disposal. */
  includeCgtExemption: boolean;
}

export interface WrapperOutcome {
  finalNetValue: number;
  totalContributed: number;
  grossGainBeforeTax: number;
  totalTaxPaid: number;
  netGain: number;
  effectiveTaxOnGain: number;
}

export interface IrishIsaComparisonResult {
  years: number;
  annualReturnPct: number;
  /** Like-for-like contributions actually modelled (capped at €12,000/yr to match the Investment Account statutory cap). */
  effectiveInitialAmount: number;
  effectiveAnnualContribution: number;
  cappedByAnnualLimit: boolean;
  totalContributed: number;
  grossValueNoTax: number;
  sia: WrapperOutcome & {
    firstYearAboveThreshold: number | null;
    yearsTaxFree: number;
  };
  etf: WrapperOutcome & {
    deemedDisposalEvents: number;
    exitTaxRate: number;
  };
  directShares: WrapperOutcome & {
    cgtRate: number;
    exemptionUsed: number;
  };
  siaVsEtfDiff: number;
  siaVsSharesDiff: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

/**
 * Compare three Irish retail investment tax wrappers over 1–20 years on the same contributed amounts:
 * 1. New Investment Account (SIA): 0% tax up to €50,000 value, 1% annual flat tax on value above €50,000
 *    (approximated from average yearly balance; statutory rule uses average of daily values).
 * 2. Irish-domiciled / EU UCITS ETF outside the account: exit tax (35% from 2027 / 38% 2026, both enacted)
 *    with tranche-by-tranche 8-year deemed disposal and final exit tax.
 * 3. Direct shares outside the account: CGT (31% / 33%) on final disposal after optional €1,270 annual exemption
 *    (capital growth only; dividends taxed separately at marginal income tax + USC + PRSI).
 */
export function compareIrishIsaWrappers(raw: IrishIsaCompareInput): IrishIsaComparisonResult {
  const years = Math.round(clamp(raw.years, 1, 20));
  const annualReturnPct = clamp(raw.annualReturnPct, 0, 15);
  const r = annualReturnPct / 100;

  const cleanInitial = Math.max(0, Number.isFinite(raw.initialAmount) ? raw.initialAmount : 0);
  const cleanAnnual = Math.max(0, Number.isFinite(raw.annualContribution) ? raw.annualContribution : 0);

  const cap = IRISH_SIA_RULES.annualContributionCap;
  const effectiveInitialAmount = Math.min(cleanInitial, cap);
  const effectiveAnnualContribution = Math.min(cleanAnnual, cap);
  const cappedByAnnualLimit = cleanInitial > cap || (years > 1 && cleanAnnual > cap);

  const contributions: number[] = [];
  for (let y = 1; y <= years; y++) {
    contributions.push(y === 1 ? effectiveInitialAmount : effectiveAnnualContribution);
  }
  const totalContributed = contributions.reduce((a, b) => a + b, 0);

  // 0. Baseline: 0% tax gross compounding (for gross gain reference)
  let grossBalance = 0;
  for (let y = 0; y < years; y++) {
    grossBalance = (grossBalance + contributions[y]) * (1 + r);
  }
  const grossGainBeforeTax = Math.max(0, grossBalance - totalContributed);

  // 1. Ireland's New Investment Account (SIA)
  let siaBalance = 0;
  let siaTaxPaid = 0;
  let firstYearAboveThreshold: number | null = null;
  let yearsTaxFree = 0;

  for (let y = 1; y <= years; y++) {
    const startOfYear = siaBalance + contributions[y - 1];
    const endBeforeTax = startOfYear * (1 + r);
    const avgValue = (startOfYear + endBeforeTax) / 2;
    const excess = Math.max(0, avgValue - IRISH_SIA_RULES.taxFreeThreshold);
    const annualTax = excess * IRISH_SIA_RULES.annualFlatRateAboveThreshold;
    if (annualTax > 0) {
      if (firstYearAboveThreshold === null) firstYearAboveThreshold = y;
    } else {
      yearsTaxFree += 1;
    }
    siaTaxPaid += annualTax;
    siaBalance = Math.max(0, endBeforeTax - annualTax);
  }

  // 2. Irish ETF outside Investment Account (tranche-by-tranche 8-year deemed disposal + exit)
  const etfRate = clamp(raw.etfExitTaxRate, 0, 1);
  interface Tranche {
    value: number;
    costBase: number;
    age: number;
  }
  const tranches: Tranche[] = [];
  let etfTaxPaid = 0;
  let deemedDisposalEvents = 0;

  for (let y = 1; y <= years; y++) {
    const contrib = contributions[y - 1];
    if (contrib > 0) {
      tranches.push({ value: contrib, costBase: contrib, age: 0 });
    }
    for (const t of tranches) {
      t.value *= 1 + r;
      t.age += 1;
      // Deemed disposal on every 8th anniversary (excluding final year which is actual disposal)
      if (t.age % IRISH_SIA_RULES.deemedDisposalYears === 0 && y < years) {
        const deemedGain = Math.max(0, t.value - t.costBase);
        if (deemedGain > 0) {
          const tax = deemedGain * etfRate;
          etfTaxPaid += tax;
          t.value -= tax;
          t.costBase = t.value;
          deemedDisposalEvents += 1;
        }
      }
    }
  }
  // Final disposal at end of horizon
  let etfFinalNet = 0;
  for (const t of tranches) {
    const finalGain = Math.max(0, t.value - t.costBase);
    const finalTax = finalGain * etfRate;
    etfTaxPaid += finalTax;
    etfFinalNet += t.value - finalTax;
  }

  // 3. Direct Shares outside Investment Account (CGT on final disposal)
  const cgtRate = clamp(raw.cgtRate, 0, 1);
  const exemptionUsed = raw.includeCgtExemption ? Math.min(grossGainBeforeTax, IRISH_SIA_RULES.cgtAnnualExemption) : 0;
  const cgtTaxableGain = Math.max(0, grossGainBeforeTax - exemptionUsed);
  const cgtTaxPaid = cgtTaxableGain * cgtRate;
  const sharesFinalNet = grossBalance - cgtTaxPaid;

  const mkOutcome = (finalNetValue: number, totalTaxPaid: number): WrapperOutcome => {
    const netGain = finalNetValue - totalContributed;
    const effectiveTaxOnGain = grossGainBeforeTax > 0 ? totalTaxPaid / grossGainBeforeTax : 0;
    return {
      finalNetValue,
      totalContributed,
      grossGainBeforeTax,
      totalTaxPaid,
      netGain,
      effectiveTaxOnGain,
    };
  };

  return {
    years,
    annualReturnPct,
    effectiveInitialAmount,
    effectiveAnnualContribution,
    cappedByAnnualLimit,
    totalContributed,
    grossValueNoTax: grossBalance,
    sia: {
      ...mkOutcome(siaBalance, siaTaxPaid),
      firstYearAboveThreshold,
      yearsTaxFree,
    },
    etf: {
      ...mkOutcome(etfFinalNet, etfTaxPaid),
      deemedDisposalEvents,
      exitTaxRate: etfRate,
    },
    directShares: {
      ...mkOutcome(sharesFinalNet, cgtTaxPaid),
      cgtRate,
      exemptionUsed,
    },
    siaVsEtfDiff: siaBalance - etfFinalNet,
    siaVsSharesDiff: siaBalance - sharesFinalNet,
  };
}
