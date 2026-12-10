/**
 * Benefit in Kind on an employer-provided car for the 2026 tax year (s.121 TCA 1997).
 *
 * Sources (Revenue, published 19 January 2026):
 * - https://www.revenue.ie/en/employing-people/benefit-in-kind-for-employers/private-use-company-cars/calculate-value-benefit.aspx
 *   Cash equivalent = (Original Market Value after reductions) × the category percentage
 *   for annual business kilometres. Employee contributions paid directly to the employer
 *   reduce the cash equivalent.
 * - https://www.revenue.ie/en/employing-people/benefit-in-kind-for-employers/private-use-company-cars/exemptions.aspx
 *   Pure electric cars (motive power from electricity only; hybrids do not qualify) get an
 *   extra €20,000 Original Market Value reduction in 2026, on top of the €10,000 temporary
 *   reduction that applies to categories A1–D. If the reductions take Original Market Value
 *   to nil, no BIK arises.
 * - Tax and Duty Manual Part 05-01-01b.
 *
 * This module covers cars made available for the whole of 2026. It does not cover vans,
 * pool cars or later years, when the temporary reduction tapers.
 */

export const BIK_TAX_YEAR = 2026;
/** Temporary Original Market Value reduction for 2023–2026, categories A1, A, B, C and D only (not E). */
export const TEMPORARY_OMV_REDUCTION_2026 = 10_000;
/** Extra Original Market Value reduction for pure electric cars made available in 2026. */
export const EV_OMV_REDUCTION_2026 = 20_000;

export type VehicleCategory = 'A1' | 'A' | 'B' | 'C' | 'D' | 'E';

export const CO2_CATEGORY_LIMITS: { category: VehicleCategory; maxCo2: number | null }[] = [
  { category: 'A1', maxCo2: 0 },
  { category: 'A', maxCo2: 59 },
  { category: 'B', maxCo2: 99 },
  { category: 'C', maxCo2: 139 },
  { category: 'D', maxCo2: 179 },
  { category: 'E', maxCo2: null },
];

/** Table A: percentage of reduced Original Market Value, by business kilometres and category. */
export const BIK_RATES_2026: { minKm: number; maxKm: number | null; rates: Record<VehicleCategory, number> }[] = [
  { minKm: 0, maxKm: 26_000, rates: { A1: 0.15, A: 0.225, B: 0.2625, C: 0.3, D: 0.3375, E: 0.375 } },
  { minKm: 26_001, maxKm: 39_000, rates: { A1: 0.12, A: 0.18, B: 0.21, C: 0.24, D: 0.27, E: 0.3 } },
  { minKm: 39_001, maxKm: 48_000, rates: { A1: 0.09, A: 0.135, B: 0.1575, C: 0.18, D: 0.2025, E: 0.225 } },
  { minKm: 48_001, maxKm: null, rates: { A1: 0.06, A: 0.09, B: 0.105, C: 0.12, D: 0.135, E: 0.15 } },
];

export type CompanyCarBikInput = {
  /** Original Market Value: the Irish list price at first registration, including VAT and VRT. */
  omv: number;
  /**
   * Purchase discount, as a percentage of the Original Market Value (Revenue example 3: €25,000 less 15% fleet
   * discount, taken as the 10% an ordinary retail customer would get, gives €22,500). Revenue says the discount
   * is usually no more than 10%; higher only where it is available to an ordinary retail customer.
   */
  purchaseDiscountPct?: number;
  /** Official CO2 emissions in g/km. 0 g/km is category A1. */
  co2: number;
  businessKm: number;
  /**
   * Pure electric car (motive power from electricity only). Hybrids do not qualify.
   * Ignored when CO2 is above 0 g/km.
   */
  isElectric?: boolean;
  /** Annual amount the employee pays the employer towards running costs. */
  runningContribution?: number;
  /** Lump sum towards the purchase, deducted in the first year only. */
  purchaseContribution?: number;
  /** Highest income-tax rate, used only for the optional extra-tax estimate. */
  taxRate?: 0.2 | 0.4;
};

export type CompanyCarBikResult = {
  /** Original Market Value as entered, before any purchase discount. */
  omvEntered: number;
  discountPct: number;
  /** Original Market Value after the purchase discount, before the 2026 reductions. */
  omv: number;
  co2: number;
  businessKm: number;
  isElectric: boolean;
  category: VehicleCategory;
  rate: number;
  temporaryReduction: number;
  evReduction: number;
  reducedOmv: number;
  cashEquivalent: number;
  runningContribution: number;
  purchaseContribution: number;
  notionalPay: number;
  weekly: number;
  monthly: number;
  taxRate: 0.2 | 0.4;
  estimatedIncomeTax: number;
};

function clean(n: number | undefined): number {
  if (n === undefined || !Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

/** Round to the nearest cent (half up). */
export function roundEuro(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function categoryFromCo2(co2: number): VehicleCategory {
  const grams = clean(co2);
  if (grams <= 0) return 'A1';
  if (grams <= 59) return 'A';
  if (grams <= 99) return 'B';
  if (grams <= 139) return 'C';
  if (grams <= 179) return 'D';
  return 'E';
}

export function rateFor(category: VehicleCategory, businessKm: number): number {
  const km = Math.floor(clean(businessKm));
  const band = BIK_RATES_2026.find((b) => km >= b.minKm && (b.maxKm === null || km <= b.maxKm));
  return (band ?? BIK_RATES_2026[0]).rates[category];
}

export function calculateCompanyCarBik(input: CompanyCarBikInput): CompanyCarBikResult {
  const omvEntered = clean(input.omv);
  const discountPct = Math.min(100, clean(input.purchaseDiscountPct));
  const omv = roundEuro(omvEntered * (1 - discountPct / 100));
  const co2 = clean(input.co2);
  const businessKm = Math.floor(clean(input.businessKm));
  const category = categoryFromCo2(co2);
  const isElectric = Boolean(input.isElectric) && co2 === 0;
  const runningContribution = clean(input.runningContribution);
  const purchaseContribution = clean(input.purchaseContribution);
  const taxRate = input.taxRate === 0.2 ? 0.2 : 0.4;

  const temporaryReduction = category === 'E' ? 0 : Math.min(TEMPORARY_OMV_REDUCTION_2026, omv);
  const afterTemporary = Math.max(0, omv - temporaryReduction);
  const evReduction = isElectric ? Math.min(EV_OMV_REDUCTION_2026, afterTemporary) : 0;
  const reducedOmv = Math.max(0, omv - temporaryReduction - evReduction);
  const rate = rateFor(category, businessKm);
  const cashEquivalent = roundEuro(reducedOmv * rate);
  const notionalPay = roundEuro(Math.max(0, cashEquivalent - runningContribution - purchaseContribution));

  return {
    omvEntered,
    discountPct,
    omv,
    co2,
    businessKm,
    isElectric,
    category,
    rate,
    temporaryReduction,
    evReduction,
    reducedOmv,
    cashEquivalent,
    runningContribution,
    purchaseContribution,
    notionalPay,
    weekly: roundEuro(notionalPay / 52),
    monthly: roundEuro(notionalPay / 12),
    taxRate,
    estimatedIncomeTax: roundEuro(notionalPay * taxRate),
  };
}
