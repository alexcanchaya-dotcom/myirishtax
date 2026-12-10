/**
 * Compare take-home on the same yearly gross as a PAYE employee vs a sole trader (Class S).
 *
 * Uses the existing PAYE and contractor engines and the same rate book. No new rates.
 * Class S is only wired for 2026 and earlier (same limit as the contractor calculator).
 * Employer PRSI, holiday pay and benefits are not included: those figures are not in the engines.
 */

import { getDefaultTaxYear, listSupportedYears } from './config/taxYearConfig';
import { calculateNetIncome } from './taxEngine';
import { calculateContractorTax } from './taxEngine/contractorCalculator';

/** Same ceiling as the contractor calculator: Class S is not part of the Budget 2027 work. */
export const CONTRACTOR_VS_EMPLOYEE_MAX_YEAR = 2026;

export type ContractorVsEmployeeInput = {
  grossIncome: number;
  /** Allowable expenses on the sole-trader side only. */
  expenses?: number;
  /** Pension contribution applied on both sides (income-tax relief only, same age limits). */
  pensionContribution?: number;
  age?: number;
  maritalStatus: 'single' | 'married';
  taxYear: number;
};

export type ContractorVsEmployeeSide = {
  gross: number;
  expenses: number;
  /** PAYE: gross. Sole trader: gross less expenses. */
  incomeBeforeTax: number;
  incomeTax: number;
  usc: number;
  prsi: number;
  credits: number;
  totalTax: number;
  net: number;
  netMonthly: number;
  netWeekly: number;
};

export type ContractorVsEmployeeResult = {
  taxYear: number;
  employee: ContractorVsEmployeeSide;
  contractor: ContractorVsEmployeeSide;
  /** Sole-trader net minus PAYE net. Positive means the sole trader keeps more. */
  netDifference: number;
};

export function supportedCompareYears(): number[] {
  return listSupportedYears().filter((y) => y <= CONTRACTOR_VS_EMPLOYEE_MAX_YEAR);
}

export function defaultCompareYear(): number {
  const years = supportedCompareYears();
  const preferred = Math.min(getDefaultTaxYear(), CONTRACTOR_VS_EMPLOYEE_MAX_YEAR);
  return years.includes(preferred) ? preferred : years[years.length - 1];
}

export function resolveCompareYear(year: number): number {
  const years = supportedCompareYears();
  return years.includes(year) ? year : defaultCompareYear();
}

/** Annual gross from a day rate and the number of days you expect to work. Both must be entered. */
export function annualFromDayRate(dayRate: number, daysWorked: number): number {
  const rate = Math.max(0, Number.isFinite(dayRate) ? dayRate : 0);
  const days = Math.max(0, Number.isFinite(daysWorked) ? daysWorked : 0);
  return rate * days;
}

function nonNeg(n: number | undefined): number {
  if (n === undefined || !Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

export function compareContractorVsEmployee(input: ContractorVsEmployeeInput): ContractorVsEmployeeResult {
  const taxYear = resolveCompareYear(input.taxYear);
  const gross = nonNeg(input.grossIncome);
  const expenses = nonNeg(input.expenses);
  const pensionContribution = nonNeg(input.pensionContribution);
  const age = input.age !== undefined && Number.isFinite(input.age) ? input.age : undefined;
  const maritalStatus = input.maritalStatus === 'married' ? 'married' : 'single';

  const employeeCalc = calculateNetIncome({
    income: gross,
    period: 'annual',
    maritalStatus,
    pensionContribution,
    age,
    taxYear,
  });

  const contractorCalc = calculateContractorTax({
    grossIncome: gross,
    expenses,
    pensionContribution,
    age,
    maritalStatus,
    taxYear,
  });

  const employee: ContractorVsEmployeeSide = {
    gross,
    expenses: 0,
    incomeBeforeTax: gross,
    incomeTax: employeeCalc.payeAfterCredits,
    usc: employeeCalc.uscTotal,
    prsi: employeeCalc.prsi,
    credits: employeeCalc.credits,
    totalTax: employeeCalc.totalTax,
    net: employeeCalc.netAnnual,
    netMonthly: employeeCalc.netMonthly,
    netWeekly: employeeCalc.netWeekly,
  };

  const contractor: ContractorVsEmployeeSide = {
    gross,
    expenses,
    incomeBeforeTax: contractorCalc.taxableIncome,
    incomeTax: contractorCalc.incomeTax.afterCredits,
    usc: contractorCalc.usc.total,
    prsi: contractorCalc.prsi.amount,
    credits: contractorCalc.credits.total,
    totalTax: contractorCalc.totalTaxAndPrsi,
    net: contractorCalc.netIncome,
    netMonthly: contractorCalc.monthly,
    netWeekly: contractorCalc.weekly,
  };

  return {
    taxYear,
    employee,
    contractor,
    netDifference: contractor.net - employee.net,
  };
}
