/**
 * Remote Working Relief (s.114A TCA 1997) and the tax-free daily allowance an employer may pay.
 *
 * Sources (Revenue, published 12 May 2026):
 * - https://www.revenue.ie/en/jobs-and-pensions/eworking/calculate-allowable-remote-working-costs.aspx
 *   Formula: ((A × B) ÷ C − D) × 30%. Relief at the claimant's highest income-tax rate (not USC or PRSI).
 * - https://www.revenue.ie/en/jobs-and-pensions/eworking/allowance-paid.aspx
 *   Employer may pay up to €3.20 a day without deducting income tax, PRSI or USC.
 * - Tax and Duty Manual Part 05-02-13 (updated May 2026).
 *
 * C is the number of days in the year of assessment. 2025 and 2026 have 365 days.
 * Revenue's worked examples also divide by 365.
 */

export const REMOTE_WORKING_DAILY_ALLOWANCE = 3.2;
export const REMOTE_WORKING_COST_SHARE = 0.3;
export const DAYS_IN_YEAR = 365;

export type RemoteWorkingInput = {
  bills: number;
  remoteDays: number;
  employerPaid?: number;
  /** Highest income-tax rate: 0.2 or 0.4. Relief is income tax only. */
  taxRate: 0.2 | 0.4;
};

export type RemoteWorkingResult = {
  remoteDays: number;
  /** True when the days entered were above 365, so the estimate uses 365. */
  daysCapped: boolean;
  bills: number;
  employerPaid: number;
  apportionedBills: number;
  afterEmployer: number;
  allowableCost: number;
  taxRelief: number;
  taxFreeEmployerAllowance: number;
  employerTaxableExcess: number;
};

function clean(n: number | undefined): number {
  if (n === undefined || !Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

/** Round to the nearest cent (half up), matching Revenue's Jane example (€77.67 and €31.07). */
export function roundEuro(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateRemoteWorkingRelief(input: RemoteWorkingInput): RemoteWorkingResult {
  const bills = clean(input.bills);
  const daysEntered = Math.floor(clean(input.remoteDays));
  const daysCapped = daysEntered > DAYS_IN_YEAR;
  const remoteDays = Math.min(DAYS_IN_YEAR, daysEntered);
  const employerPaid = clean(input.employerPaid);
  const taxRate = input.taxRate === 0.2 ? 0.2 : 0.4;

  const apportionedBills = roundEuro((bills * remoteDays) / DAYS_IN_YEAR);
  const afterEmployer = roundEuro(Math.max(0, apportionedBills - employerPaid));
  const allowableCost = roundEuro(afterEmployer * REMOTE_WORKING_COST_SHARE);
  const taxRelief = roundEuro(allowableCost * taxRate);
  const taxFreeEmployerAllowance = roundEuro(remoteDays * REMOTE_WORKING_DAILY_ALLOWANCE);
  const employerTaxableExcess = roundEuro(Math.max(0, employerPaid - taxFreeEmployerAllowance));

  return {
    remoteDays,
    daysCapped,
    bills,
    employerPaid,
    apportionedBills,
    afterEmployer,
    allowableCost,
    taxRelief,
    taxFreeEmployerAllowance,
    employerTaxableExcess,
  };
}
