/**
 * Health (medical) expenses tax relief, 2026 tax year (s.469 TCA 1997).
 *
 * Sources:
 * - Revenue, "Health expenses":
 *   https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/index.aspx
 *   Relief is generally at the standard rate of tax (20%). Nursing home expenses are given at the
 *   highest rate of tax (up to 40%). Amounts paid back by insurance, the HSE or compensation cannot be claimed.
 * - Revenue, "Nursing home and additional nursing care expenses":
 *   https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/nursing-home-and-additional-nursing-care-expenses.aspx
 *   Nursing home fees are a deduction from total income, only where the home provides 24-hour on-site
 *   nursing care. The 40% / 20% split depends on how much income was taxed at each rate.
 * - Revenue Tax and Duty Manual Part 15-01-12 "Health Expenses – Qualifying Expenses" (updated March 2026),
 *   section 4, Examples 1 and 2:
 *   https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-15/15-01-12.pdf
 *   Example 1: single, €60,000, €5,000 health expenses of which €3,000 nursing home → refund €1,600
 *     (€3,000 × 40% = €1,200, plus €2,000 × 20% = €400).
 *   Example 2: single, €46,000, €10,000 health expenses of which €9,000 nursing home → refund €2,400
 *     (€2,000 × 40% = €800, €7,000 × 20% = €1,400, other €1,000 × 20% = €200).
 * - Revenue, "Tax rates, bands and reliefs" (2026 column):
 *   https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx?year=2026
 *   Standard rate bands 2026: single €44,000; single with SPCCC €48,000; married one income €53,000;
 *   married two incomes €53,000 plus the lower of €35,000 or the lower earner's income.
 * - Revenue, "How do you claim health expenses?": claim within the four-year rule; keep receipts six years.
 *   https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/how-do-you-claim-health-expenses.aspx
 *
 * Limits: income tax only (not USC or PRSI). The refund is capped at income tax paid only when that is entered
 * (Revenue: relief is a tax refund; you must have paid tax in the year). Does not model age exemption / marginal relief, pension
 * contributions, or the non-transferable second-earner band between spouses.
 */

export const HEALTH_EXPENSES_STANDARD_RATE = 0.2;
export const HEALTH_EXPENSES_HIGHER_RATE = 0.4;

export const STANDARD_RATE_BAND_2026 = {
  single: 44_000,
  singleParent: 48_000,
  marriedOneIncome: 53_000,
  marriedTwoIncomesBase: 53_000,
  secondEarnerIncreaseMax: 35_000,
} as const;

export type Household = 'single' | 'single-parent' | 'married-one-income' | 'married-two-incomes';

export type MedicalExpensesInput = {
  /** Other qualifying health expenses you paid (not nursing home fees), after any insurance / HSE refund. */
  otherExpenses: number;
  /** Qualifying nursing home fees you paid (24-hour on-site nursing care), after any HSE / Fair Deal support. */
  nursingHomeFees: number;
  /** Your own income for the year. Spouse's income is added only for 'married-two-incomes'. */
  income: number;
  household: Household;
  /** Married with two incomes only: the other spouse's income. */
  spouseIncome?: number;
  /**
   * Optional: income tax paid for the year (after credits). Revenue gives health expenses relief "by way of a
   * tax refund. To benefit, you must have paid tax in the relevant year", so the refund cannot be more than this.
   * Leave undefined when not known: no cap is applied. 0 is a real value (no tax paid, no refund).
   */
  incomeTaxPaid?: number;
};

export type MedicalExpensesResult = {
  otherExpenses: number;
  nursingHomeFees: number;
  income: number;
  standardRateBand: number;
  /** Nursing home fees relieved at 40% (the part of income above the standard rate band). */
  nursingAtHigherRate: number;
  /** Nursing home fees relieved at 20%. */
  nursingAtStandardRate: number;
  /** Nursing home fees above your income, which cannot be deducted. */
  nursingNotDeductible: number;
  otherRelief: number;
  nursingRelief: number;
  nursingHigherRateRelief: number;
  nursingStandardRateRelief: number;
  /** Relief due before any cap for income tax paid. */
  reliefBeforeCap: number;
  /** True when an income tax paid figure was given and it limited the refund. */
  cappedByTaxPaid: boolean;
  /** Relief that cannot be refunded because it is more than the income tax paid. */
  reliefLostToCap: number;
  /** The refund: relief due, limited to income tax paid when that was given. */
  totalRelief: number;
};

function clean(n: number | undefined): number {
  if (n === undefined || !Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

/** Round to the nearest cent (half up). */
export function roundEuro(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function standardRateBand2026(household: Household, income: number, spouseIncome = 0): number {
  const b = STANDARD_RATE_BAND_2026;
  switch (household) {
    case 'single-parent':
      return b.singleParent;
    case 'married-one-income':
      return b.marriedOneIncome;
    case 'married-two-incomes': {
      const lower = Math.min(clean(income), clean(spouseIncome));
      return b.marriedTwoIncomesBase + Math.min(b.secondEarnerIncreaseMax, lower);
    }
    default:
      return b.single;
  }
}

export function calculateMedicalExpensesRelief(input: MedicalExpensesInput): MedicalExpensesResult {
  const otherExpenses = clean(input.otherExpenses);
  const nursingHomeFees = clean(input.nursingHomeFees);
  const ownIncome = clean(input.income);
  const spouseIncome = input.household === 'married-two-incomes' ? clean(input.spouseIncome) : 0;
  const income = ownIncome + spouseIncome;
  const standardRateBand = standardRateBand2026(input.household, ownIncome, spouseIncome);

  const nursingDeductible = Math.min(nursingHomeFees, income);
  const nursingNotDeductible = nursingHomeFees - nursingDeductible;
  const incomeAboveBand = Math.max(0, income - standardRateBand);
  const nursingAtHigherRate = Math.min(nursingDeductible, incomeAboveBand);
  const nursingAtStandardRate = nursingDeductible - nursingAtHigherRate;

  const nursingRelief =
    nursingAtHigherRate * HEALTH_EXPENSES_HIGHER_RATE + nursingAtStandardRate * HEALTH_EXPENSES_STANDARD_RATE;
  const otherRelief = otherExpenses * HEALTH_EXPENSES_STANDARD_RATE;
  const reliefBeforeCap = roundEuro(nursingRelief + otherRelief);
  const taxPaid = input.incomeTaxPaid;
  const hasTaxPaid = taxPaid !== undefined && Number.isFinite(taxPaid);
  const totalRelief = hasTaxPaid ? Math.min(reliefBeforeCap, roundEuro(clean(taxPaid))) : reliefBeforeCap;
  return {
    otherExpenses,
    nursingHomeFees,
    income,
    standardRateBand,
    nursingAtHigherRate: roundEuro(nursingAtHigherRate),
    nursingAtStandardRate: roundEuro(nursingAtStandardRate),
    nursingNotDeductible: roundEuro(nursingNotDeductible),
    otherRelief: roundEuro(otherRelief),
    nursingRelief: roundEuro(nursingRelief),
    nursingHigherRateRelief: roundEuro(nursingAtHigherRate * HEALTH_EXPENSES_HIGHER_RATE),
    nursingStandardRateRelief: roundEuro(nursingAtStandardRate * HEALTH_EXPENSES_STANDARD_RATE),
    reliefBeforeCap,
    cappedByTaxPaid: totalRelief < reliefBeforeCap,
    reliefLostToCap: roundEuro(reliefBeforeCap - totalRelief),
    totalRelief,
  };
}
