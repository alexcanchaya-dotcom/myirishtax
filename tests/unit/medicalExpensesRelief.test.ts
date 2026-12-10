import fs from 'fs';
import path from 'path';
import { pageMeta } from '../../lib/pageMeta';
import {
  calculateMedicalExpensesRelief,
  standardRateBand2026,
  HEALTH_EXPENSES_STANDARD_RATE,
  STANDARD_RATE_BAND_2026,
} from '../../lib/medicalExpensesRelief';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('medical (health) expenses relief', () => {
  it('uses 20% standard-rate relief and the 2026 standard rate bands from Revenue', () => {
    expect(HEALTH_EXPENSES_STANDARD_RATE).toBe(0.2);
    expect(STANDARD_RATE_BAND_2026).toMatchObject({
      single: 44_000,
      singleParent: 48_000,
      marriedOneIncome: 53_000,
      secondEarnerIncreaseMax: 35_000,
    });
  });

  it('Revenue TDM Example 1: single €60,000, €5,000 expenses incl. €3,000 nursing home → €1,600', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 2_000,
      nursingHomeFees: 3_000,
      income: 60_000,
      household: 'single',
    });
    expect(r.standardRateBand).toBe(44_000);
    expect(r.nursingAtHigherRate).toBe(3_000);
    expect(r.nursingAtStandardRate).toBe(0);
    expect(r.nursingHigherRateRelief).toBe(1_200);
    expect(r.otherRelief).toBe(400);
    expect(r.totalRelief).toBe(1_600);
  });

  it('Revenue TDM Example 2: single €46,000, €10,000 expenses incl. €9,000 nursing home → €2,400', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 1_000,
      nursingHomeFees: 9_000,
      income: 46_000,
      household: 'single',
    });
    expect(r.nursingAtHigherRate).toBe(2_000);
    expect(r.nursingAtStandardRate).toBe(7_000);
    expect(r.nursingHigherRateRelief).toBe(800);
    expect(r.nursingStandardRateRelief).toBe(1_400);
    expect(r.otherRelief).toBe(200);
    expect(r.totalRelief).toBe(2_400);
  });

  it('gives ordinary health expenses 20% even for a higher-rate taxpayer', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 1_500,
      nursingHomeFees: 0,
      income: 120_000,
      household: 'single',
    });
    expect(r.totalRelief).toBe(300);
  });

  it('gives nursing home fees 20% when income is at or below the cut-off point', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 0,
      nursingHomeFees: 5_000,
      income: 44_000,
      household: 'single',
    });
    expect(r.nursingAtHigherRate).toBe(0);
    expect(r.nursingAtStandardRate).toBe(5_000);
    expect(r.totalRelief).toBe(1_000);
  });

  it('cannot deduct nursing home fees above income', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 0,
      nursingHomeFees: 30_000,
      income: 20_000,
      household: 'single',
    });
    expect(r.nursingNotDeductible).toBe(10_000);
    expect(r.nursingAtStandardRate).toBe(20_000);
    expect(r.totalRelief).toBe(4_000);
  });

  it('uses €48,000 for a single parent and €53,000 for a married one-income couple', () => {
    expect(standardRateBand2026('single-parent', 50_000)).toBe(48_000);
    expect(standardRateBand2026('married-one-income', 50_000)).toBe(53_000);
    const sp = calculateMedicalExpensesRelief({
      otherExpenses: 0,
      nursingHomeFees: 4_000,
      income: 50_000,
      household: 'single-parent',
    });
    // €2,000 above €48,000 at 40%, €2,000 at 20%.
    expect(sp.nursingHigherRateRelief).toBe(800);
    expect(sp.nursingStandardRateRelief).toBe(400);
    expect(sp.totalRelief).toBe(1_200);
  });

  it('married two incomes: band is €53,000 plus the lower of €35,000 or the lower earner', () => {
    expect(standardRateBand2026('married-two-incomes', 71_000, 22_500)).toBe(75_500);
    expect(standardRateBand2026('married-two-incomes', 54_000, 35_300)).toBe(88_000);
    expect(standardRateBand2026('married-two-incomes', 40_000, 0)).toBe(53_000);
  });

  it('married two incomes: nursing home split uses combined income against the combined band', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 500,
      nursingHomeFees: 20_000,
      income: 71_000,
      spouseIncome: 22_500,
      household: 'married-two-incomes',
    });
    // Combined €93,500, band €75,500 → €18,000 at 40%, remaining €2,000 at 20%.
    expect(r.income).toBe(93_500);
    expect(r.standardRateBand).toBe(75_500);
    expect(r.nursingAtHigherRate).toBe(18_000);
    expect(r.nursingAtStandardRate).toBe(2_000);
    expect(r.totalRelief).toBe(7_200 + 400 + 100);
  });

  it('ignores a spouse income unless the couple has two incomes selected', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 0,
      nursingHomeFees: 1_000,
      income: 50_000,
      spouseIncome: 30_000,
      household: 'married-one-income',
    });
    expect(r.income).toBe(50_000);
    expect(r.standardRateBand).toBe(53_000);
  });

  it('treats zero, negative and non-numeric inputs as 0', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: -100,
      nursingHomeFees: Number.NaN,
      income: -1,
      household: 'single',
    });
    expect(r.otherExpenses).toBe(0);
    expect(r.nursingHomeFees).toBe(0);
    expect(r.income).toBe(0);
    expect(r.totalRelief).toBe(0);

    const zero = calculateMedicalExpensesRelief({
      otherExpenses: 0,
      nursingHomeFees: 0,
      income: 0,
      household: 'single',
    });
    expect(zero.totalRelief).toBe(0);
  });

  it('rounds to the cent, half up', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 100.03,
      nursingHomeFees: 0,
      income: 30_000,
      household: 'single',
    });
    // 100.03 × 20% = 20.006 → €20.01
    expect(r.totalRelief).toBe(20.01);
  });

  it('caps the refund at income tax paid when given, and reports what was lost', () => {
    const base = { otherExpenses: 2_000, nursingHomeFees: 3_000, income: 60_000, household: 'single' as const };
    const none = calculateMedicalExpensesRelief(base);
    expect(none.reliefBeforeCap).toBe(1_600);
    expect(none.cappedByTaxPaid).toBe(false);
    const high = calculateMedicalExpensesRelief({ ...base, incomeTaxPaid: 11_200 });
    expect(high.totalRelief).toBe(1_600);
    expect(high.cappedByTaxPaid).toBe(false);
    expect(high.reliefLostToCap).toBe(0);
    const low = calculateMedicalExpensesRelief({ ...base, incomeTaxPaid: 900 });
    expect(low.reliefBeforeCap).toBe(1_600);
    expect(low.totalRelief).toBe(900);
    expect(low.cappedByTaxPaid).toBe(true);
    expect(low.reliefLostToCap).toBe(700);
    const exact = calculateMedicalExpensesRelief({ ...base, incomeTaxPaid: 1_600 });
    expect(exact.totalRelief).toBe(1_600);
    expect(exact.cappedByTaxPaid).toBe(false);
  });

  it('income tax paid of 0 means no refund; negative or NaN is treated as 0; undefined means no cap', () => {
    const base = { otherExpenses: 1_000, nursingHomeFees: 0, income: 30_000, household: 'single' as const };
    expect(calculateMedicalExpensesRelief({ ...base, incomeTaxPaid: 0 }).totalRelief).toBe(0);
    expect(calculateMedicalExpensesRelief({ ...base, incomeTaxPaid: -50 }).totalRelief).toBe(0);
    expect(calculateMedicalExpensesRelief({ ...base, incomeTaxPaid: Number.NaN }).totalRelief).toBe(200);
    expect(calculateMedicalExpensesRelief({ ...base, incomeTaxPaid: undefined }).totalRelief).toBe(200);
  });

  it('Revenue Example 2 is not capped by the €5,450 income tax paid in the example', () => {
    const r = calculateMedicalExpensesRelief({
      otherExpenses: 1_000,
      nursingHomeFees: 9_000,
      income: 46_000,
      household: 'single',
      incomeTaxPaid: 5_450,
    });
    expect(r.totalRelief).toBe(2_400);
  });

  it('nursing home fees exactly equal to income above the cut-off all get 40%', () => {
    const r = calculateMedicalExpensesRelief({ otherExpenses: 0, nursingHomeFees: 6_000, income: 50_000, household: 'single' });
    expect(r.nursingAtHigherRate).toBe(6_000);
    expect(r.nursingAtStandardRate).toBe(0);
    expect(r.totalRelief).toBe(2_400);
  });

  it('page shows the income tax paid input and the cap note', () => {
    const client = read('app/medical-expenses-relief/MedicalExpensesReliefClient.tsx');
    expect(client).toContain('Income tax you paid for the year (optional)');
    expect(client).toContain('incomeTaxPaid: incomeTaxPaid > 0 ? incomeTaxPaid : undefined');
    expect(client).toContain('Revenue gives this relief as a refund of tax paid');
    expect(client).toContain('no limit is applied');
  });

  it('page wiring: meta, OG tags, canonical, trust strip, related box, sitemap, menu, footer', () => {
    const page = read('app/medical-expenses-relief/page.tsx');
    const client = read('app/medical-expenses-relief/MedicalExpensesReliefClient.tsx');
    expect(page).toContain("path: '/medical-expenses-relief'");
    const meta = pageMeta({
      title: 'Medical expenses tax relief calculator (Ireland) | MyIrishTax',
      description: 'd',
      path: '/medical-expenses-relief',
    });
    expect(meta.openGraph).toMatchObject({ url: 'https://myirishtax.com/medical-expenses-relief' });
    expect(meta.alternates).toEqual({ canonical: '/medical-expenses-relief' });
    expect(page).toContain("title: 'Medical expenses tax relief calculator (Ireland) | MyIrishTax'");
    expect(client).toContain('<TrustStrip');
    expect(client).toContain('<TaxDisclaimer />');
    expect(client).toContain('<RelatedCalculators current="medical-expenses" />');
    expect(client).toContain('aria-live="polite"');
    expect(read('app/sitemap.ts')).toContain("'/medical-expenses-relief': '2026-12-07'");
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/medical-expenses-relief'");
    expect(read('components/NavBar.tsx')).toContain("href: '/medical-expenses-relief'");
    expect(read('app/layout.tsx')).toContain('href="/medical-expenses-relief"');
  });

  it('cites Revenue sources and has no accountant or ACCA wording', () => {
    const client = read('app/medical-expenses-relief/MedicalExpensesReliefClient.tsx');
    const lib = read('lib/medicalExpensesRelief.ts');
    expect(client + lib).toContain('https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/index.aspx');
    expect(lib).toContain('part-15/15-01-12.pdf');
    expect(client + lib).not.toMatch(/accountant|\bACCA\b/i);
    expect(client).toContain('What this estimate does not cover');
  });
});
