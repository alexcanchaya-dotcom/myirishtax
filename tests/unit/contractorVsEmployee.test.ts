import fs from 'fs';
import path from 'path';
import { calculateNetIncome } from '../../lib/taxEngine';
import { calculateContractorTax } from '../../lib/taxEngine/contractorCalculator';
import {
  annualFromDayRate,
  compareContractorVsEmployee,
  CONTRACTOR_VS_EMPLOYEE_MAX_YEAR,
  defaultCompareYear,
  resolveCompareYear,
  supportedCompareYears,
} from '../../lib/contractorVsEmployee';

const read = (p: string) =>
  fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('contractor vs employee comparison', () => {
  it('stays on 2026 and earlier, defaulting to the current tax year when supported', () => {
    expect(CONTRACTOR_VS_EMPLOYEE_MAX_YEAR).toBe(2026);
    expect(supportedCompareYears().every((y) => y <= 2026)).toBe(true);
    expect(supportedCompareYears()).toContain(2026);
    expect(defaultCompareYear()).toBe(2026);
    expect(resolveCompareYear(2026)).toBe(2026);
    expect(resolveCompareYear(2027)).toBe(2026);
    expect(resolveCompareYear(1999)).toBe(2026);
  });

  it('€60,000 single, 2026, no expenses: uses both engines and the totals add up', () => {
    const result = compareContractorVsEmployee({
      grossIncome: 60000,
      maritalStatus: 'single',
      taxYear: 2026,
    });
    const employee = calculateNetIncome({
      income: 60000,
      period: 'annual',
      maritalStatus: 'single',
      taxYear: 2026,
    });
    const contractor = calculateContractorTax({
      grossIncome: 60000,
      expenses: 0,
      maritalStatus: 'single',
      taxYear: 2026,
    });

    expect(result.employee.net).toBeCloseTo(employee.netAnnual, 6);
    expect(result.employee.incomeTax).toBeCloseTo(employee.payeAfterCredits, 6);
    expect(result.employee.usc).toBeCloseTo(employee.uscTotal, 6);
    expect(result.employee.prsi).toBeCloseTo(employee.prsi, 6);
    expect(result.employee.totalTax).toBeCloseTo(employee.totalTax, 6);
    expect(result.employee.net + result.employee.totalTax).toBeCloseTo(60000, 6);

    expect(result.contractor.net).toBeCloseTo(contractor.netIncome, 6);
    expect(result.contractor.incomeTax).toBeCloseTo(contractor.incomeTax.afterCredits, 6);
    expect(result.contractor.usc).toBeCloseTo(contractor.usc.total, 6);
    expect(result.contractor.prsi).toBeCloseTo(contractor.prsi.amount, 6);
    expect(result.contractor.totalTax).toBeCloseTo(contractor.totalTaxAndPrsi, 6);
    expect(result.contractor.net + result.contractor.totalTax).toBeCloseTo(60000, 6);

    expect(result.netDifference).toBeCloseTo(contractor.netIncome - employee.netAnnual, 6);
    // 2026 mid-range, no expenses: Personal + Employee / Earned Income credits match, as do USC and PRSI, so take-home matches.
    expect(result.employee.credits).toBe(4000);
    expect(result.contractor.credits).toBe(4000);
    expect(result.employee.usc).toBeCloseTo(result.contractor.usc, 6);
    expect(result.employee.prsi).toBeCloseTo(result.contractor.prsi, 6);
    expect(result.employee.net).toBeCloseTo(44924.68, 2);
    expect(result.netDifference).toBeCloseTo(0, 6);
  });

  it('Class S €650 minimum leaves a sole trader worse off than PAYE at €8,000', () => {
    const result = compareContractorVsEmployee({
      grossIncome: 8000,
      maritalStatus: 'single',
      taxYear: 2026,
    });
    expect(result.employee.prsi).toBe(0);
    expect(result.employee.net).toBe(8000);
    expect(result.contractor.prsi).toBe(650);
    expect(result.contractor.net).toBe(7350);
    expect(result.netDifference).toBe(-650);
  });

  it('expenses reduce the sole-trader side only', () => {
    const none = compareContractorVsEmployee({
      grossIncome: 60000,
      expenses: 0,
      maritalStatus: 'single',
      taxYear: 2026,
    });
    const withExp = compareContractorVsEmployee({
      grossIncome: 60000,
      expenses: 10000,
      maritalStatus: 'single',
      taxYear: 2026,
    });
    expect(withExp.employee.net).toBeCloseTo(none.employee.net, 6);
    expect(withExp.contractor.expenses).toBe(10000);
    expect(withExp.contractor.incomeBeforeTax).toBe(50000);
    // Expenses are real costs, so cash left after tax is lower even though the tax bill falls.
    expect(withExp.contractor.net).toBeLessThan(none.contractor.net);
    expect(withExp.contractor.net).toBeCloseTo(39648.43, 2);
    expect(withExp.contractor.totalTax).toBeLessThan(none.contractor.totalTax);
  });

  it('USC surcharge on sole-trader income above €100,000 is not charged on PAYE of the same gross', () => {
    const result = compareContractorVsEmployee({
      grossIncome: 150000,
      maritalStatus: 'single',
      taxYear: 2026,
    });
    expect(result.contractor.usc).toBeGreaterThan(result.employee.usc);
    expect(result.contractor.usc - result.employee.usc).toBeCloseTo(1500, 2); // 3% × €50,000
  });

  it('treats empty, negative or non-numeric amounts as 0', () => {
    const result = compareContractorVsEmployee({
      grossIncome: Number.NaN,
      expenses: -500,
      pensionContribution: undefined,
      maritalStatus: 'single',
      taxYear: 2026,
    });
    expect(result.employee.gross).toBe(0);
    expect(result.contractor.expenses).toBe(0);
    expect(result.employee.net).toBe(0);
    expect(result.contractor.net).toBe(0);
  });

  it('annualFromDayRate multiplies a day rate by the days you enter', () => {
    expect(annualFromDayRate(300, 220)).toBe(66000);
    expect(annualFromDayRate(-10, 220)).toBe(0);
    expect(annualFromDayRate(300, Number.NaN)).toBe(0);
  });

  it('page, sitemap, menu, related box and trust strip are wired, with no type=number boxes', () => {
    const page = read('app/contractor-vs-employee/page.tsx');
    const client = read('app/contractor-vs-employee/ContractorVsEmployeeClient.tsx');
    expect(page).toContain("title: 'Contractor vs employee tax calculator (Ireland) | MyIrishTax'");
    expect(page).toContain("path: '/contractor-vs-employee'");
    expect(client).toContain('<TrustStrip');
    expect(client).toContain('<TaxDisclaimer />');
    expect(client).toContain('<RelatedCalculators current="contractor-vs-employee" />');
    expect(client).toContain('<CalculatorInput');
    expect(client).not.toContain('type="number"');
    expect(client).not.toMatch(/accountant|\bACCA\b/i);
    expect(page).not.toMatch(/accountant|\bACCA\b/i);
    expect(read('app/sitemap.ts')).toContain("'/contractor-vs-employee': '2026-12-03'");
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/contractor-vs-employee'");
    expect(read('components/NavBar.tsx')).toContain("href: '/contractor-vs-employee'");
    expect(read('app/layout.tsx')).toContain('href="/contractor-vs-employee"');
    expect(read('app/contractor-calculator/ContractorCalculatorClient.tsx')).toContain(
      'href="/contractor-vs-employee"',
    );
  });
});
