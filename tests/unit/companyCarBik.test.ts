import fs from 'fs';
import path from 'path';
import { pageMeta } from '../../lib/pageMeta';
import {
  BIK_TAX_YEAR,
  EV_OMV_REDUCTION_2026,
  TEMPORARY_OMV_REDUCTION_2026,
  calculateCompanyCarBik,
  categoryFromCo2,
  rateFor,
} from '../../lib/companyCarBik';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('company car BIK 2026', () => {
  it('uses the published 2026 reductions', () => {
    expect(BIK_TAX_YEAR).toBe(2026);
    expect(TEMPORARY_OMV_REDUCTION_2026).toBe(10_000);
    expect(EV_OMV_REDUCTION_2026).toBe(20_000);
  });

  it('maps official CO2 bands, including the edges', () => {
    expect(categoryFromCo2(0)).toBe('A1');
    expect(categoryFromCo2(1)).toBe('A');
    expect(categoryFromCo2(59)).toBe('A');
    expect(categoryFromCo2(60)).toBe('B');
    expect(categoryFromCo2(99)).toBe('B');
    expect(categoryFromCo2(100)).toBe('C');
    expect(categoryFromCo2(139)).toBe('C');
    expect(categoryFromCo2(140)).toBe('D');
    expect(categoryFromCo2(179)).toBe('D');
    expect(categoryFromCo2(180)).toBe('E');
  });

  it('maps official business-kilometre bands, including the edges', () => {
    expect(rateFor('A1', 0)).toBe(0.15);
    expect(rateFor('A1', 26_000)).toBe(0.15);
    expect(rateFor('A1', 26_001)).toBe(0.12);
    expect(rateFor('C', 39_000)).toBe(0.24);
    expect(rateFor('C', 39_001)).toBe(0.18);
    expect(rateFor('E', 48_000)).toBe(0.225);
    expect(rateFor('E', 48_001)).toBe(0.15);
    expect(rateFor('A', 24_000)).toBe(0.225);
  });

  it("matches Revenue Example 4: €30,000, 105 g/km, 22,000 km → €6,000", () => {
    // 105 g/km is category C; 22,000 km is 30%. (€30,000 − €10,000) × 30% = €6,000.
    const r = calculateCompanyCarBik({ omv: 30_000, co2: 105, businessKm: 22_000 });
    expect(r.category).toBe('C');
    expect(r.rate).toBe(0.3);
    expect(r.temporaryReduction).toBe(10_000);
    expect(r.evReduction).toBe(0);
    expect(r.reducedOmv).toBe(20_000);
    expect(r.cashEquivalent).toBe(6_000);
    expect(r.notionalPay).toBe(6_000);
    expect(r.monthly).toBe(500);
    expect(r.weekly).toBe(115.38);
  });

  it("matches Revenue Example 5 (2026): category E has no €10,000 reduction, €18,750", () => {
    const r = calculateCompanyCarBik({ omv: 50_000, co2: 195, businessKm: 24_000 });
    expect(r.category).toBe('E');
    expect(r.rate).toBe(0.375);
    expect(r.temporaryReduction).toBe(0);
    expect(r.evReduction).toBe(0);
    expect(r.reducedOmv).toBe(50_000);
    expect(r.cashEquivalent).toBe(18_750);
    expect(r.notionalPay).toBe(18_750);
    expect(r.monthly).toBe(1_562.5);
  });

  it("matches Revenue Example 6 (2026 electric car): €3,150 notional pay", () => {
    const r = calculateCompanyCarBik({
      omv: 55_000,
      co2: 0,
      businessKm: 23_000,
      isElectric: true,
      runningContribution: 600,
    });
    expect(r.category).toBe('A1');
    expect(r.rate).toBe(0.15);
    expect(r.isElectric).toBe(true);
    expect(r.temporaryReduction).toBe(10_000);
    expect(r.evReduction).toBe(20_000);
    expect(r.reducedOmv).toBe(25_000);
    expect(r.cashEquivalent).toBe(3_750);
    expect(r.runningContribution).toBe(600);
    expect(r.notionalPay).toBe(3_150);
    expect(r.estimatedIncomeTax).toBe(1_260);
  });

  it("matches Revenue Example 7 year 1 (2026): lump sum and annual contribution leave €700", () => {
    const r = calculateCompanyCarBik({
      omv: 29_000,
      co2: 120,
      businessKm: 19_000,
      runningContribution: 1_000,
      purchaseContribution: 4_000,
    });
    expect(r.category).toBe('C');
    expect(r.rate).toBe(0.3);
    expect(r.reducedOmv).toBe(19_000);
    expect(r.cashEquivalent).toBe(5_700);
    expect(r.notionalPay).toBe(700);
  });

  it("matches Revenue Examples 1 to 3: Original Market Value is the Irish price, and a purchase discount reduces it (€25,000 at 90% = €22,500)", () => {
    // Example 1: second-hand car originally worth €25,000 → OMV €25,000 (no discount).
    expect(calculateCompanyCarBik({ omv: 25_000, co2: 105, businessKm: 22_000 }).omv).toBe(25_000);
    // Example 2: imported car, Irish value at first registration €25,000 → OMV €25,000 (the foreign €27,000 is ignored).
    expect(calculateCompanyCarBik({ omv: 25_000, co2: 105, businessKm: 22_000 }).omvEntered).toBe(25_000);
    // Example 3: €25,000 cars with a 10% discount an ordinary retail customer would get → €22,500.
    const r = calculateCompanyCarBik({ omv: 25_000, purchaseDiscountPct: 10, co2: 105, businessKm: 22_000 });
    expect(r.omv).toBe(22_500);
    expect(r.omvEntered).toBe(25_000);
    // Then the usual 2026 steps: €22,500 − €10,000 = €12,500 at 30% = €3,750.
    expect(r.reducedOmv).toBe(12_500);
    expect(r.cashEquivalent).toBe(3_750);
  });

  it('keeps the discount between 0% and 100% and treats blank or negative as none', () => {
    expect(calculateCompanyCarBik({ omv: 30_000, purchaseDiscountPct: -5, co2: 105, businessKm: 22_000 }).omv).toBe(30_000);
    expect(calculateCompanyCarBik({ omv: 30_000, purchaseDiscountPct: Number.NaN, co2: 105, businessKm: 22_000 }).omv).toBe(30_000);
    const full = calculateCompanyCarBik({ omv: 30_000, purchaseDiscountPct: 250, co2: 105, businessKm: 22_000 });
    expect(full.discountPct).toBe(100);
    expect(full.omv).toBe(0);
    expect(full.notionalPay).toBe(0);
  });

  it('Revenue Example 5 (category E) is unchanged by a 0% discount and the electric reduction needs 0 g/km', () => {
    const e = calculateCompanyCarBik({ omv: 50_000, co2: 195, businessKm: 24_000, isElectric: true });
    expect(e.evReduction).toBe(0);
    expect(e.notionalPay).toBe(18_750);
  });

  it('page offers a purchase discount input with the 10% guidance', () => {
    const client = read('app/company-car-bik/CompanyCarBikClient.tsx');
    expect(client).toContain('Discount you got when the car was bought (%)');
    expect(client).toContain('usually no more than 10%');
  });

  it('does not give the electric-car reduction to a hybrid, even if marked electric', () => {
    const r = calculateCompanyCarBik({
      omv: 55_000,
      co2: 40,
      businessKm: 23_000,
      isElectric: true,
    });
    expect(r.category).toBe('A');
    expect(r.isElectric).toBe(false);
    expect(r.evReduction).toBe(0);
    expect(r.temporaryReduction).toBe(10_000);
    expect(r.reducedOmv).toBe(45_000);
    expect(r.cashEquivalent).toBe(10_125);
  });

  it('floors notional pay at €0 when reductions take Original Market Value to nil', () => {
    const r = calculateCompanyCarBik({ omv: 25_000, co2: 0, businessKm: 10_000, isElectric: true });
    expect(r.temporaryReduction).toBe(10_000);
    expect(r.evReduction).toBe(15_000);
    expect(r.reducedOmv).toBe(0);
    expect(r.cashEquivalent).toBe(0);
    expect(r.notionalPay).toBe(0);
    expect(r.estimatedIncomeTax).toBe(0);
  });

  it('floors notional pay at €0 when contributions exceed the cash equivalent', () => {
    const r = calculateCompanyCarBik({
      omv: 30_000,
      co2: 105,
      businessKm: 22_000,
      runningContribution: 10_000,
    });
    expect(r.cashEquivalent).toBe(6_000);
    expect(r.notionalPay).toBe(0);
  });

  it('estimates extra income tax at 20% or 40%, income tax only', () => {
    const high = calculateCompanyCarBik({ omv: 30_000, co2: 105, businessKm: 22_000, taxRate: 0.4 });
    const standard = calculateCompanyCarBik({ omv: 30_000, co2: 105, businessKm: 22_000, taxRate: 0.2 });
    expect(high.notionalPay).toBe(6_000);
    expect(high.estimatedIncomeTax).toBe(2_400);
    expect(standard.estimatedIncomeTax).toBe(1_200);
  });

  it('treats empty, negative or non-numeric amounts as 0 and floors fractional kilometres', () => {
    const r = calculateCompanyCarBik({
      omv: Number.NaN,
      co2: -10,
      businessKm: 22_000.8,
      runningContribution: -50,
      purchaseContribution: undefined,
    });
    expect(r.omv).toBe(0);
    expect(r.co2).toBe(0);
    expect(r.category).toBe('A1');
    expect(r.businessKm).toBe(22_000);
    expect(r.runningContribution).toBe(0);
    expect(r.purchaseContribution).toBe(0);
    expect(r.notionalPay).toBe(0);
  });

  it('page wiring: meta, OG tags, trust strip, related box, sitemap, menu, footer', () => {
    const page = read('app/company-car-bik/page.tsx');
    const client = read('app/company-car-bik/CompanyCarBikClient.tsx');
    expect(page).toContain("path: '/company-car-bik'");
    expect(page).toContain("title: 'Company car BIK calculator (Ireland) | MyIrishTax'");
    expect(page).toContain('including the electric-car reduction');
    const meta = pageMeta({
      title: 'Company car BIK calculator (Ireland) | MyIrishTax',
      description:
        'Estimate the 2026 Irish Benefit in Kind on an employer-provided car from Original Market Value, CO2 and business kilometres, including the electric-car reduction. Estimate only; not financial or tax advice.',
      path: '/company-car-bik',
    });
    expect(meta.openGraph).toMatchObject({
      title: 'Company car BIK calculator (Ireland) | MyIrishTax',
      url: 'https://myirishtax.com/company-car-bik',
    });
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'Company car BIK calculator (Ireland) | MyIrishTax',
    });
    expect(meta.alternates).toEqual({ canonical: '/company-car-bik' });
    expect(client).toContain('<TrustStrip');
    expect(client).toContain('<TaxDisclaimer />');
    expect(client).toContain('<RelatedCalculators current="company-car-bik" />');
    expect(read('app/sitemap.ts')).toContain("'/company-car-bik': '2026-12-06'");
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/company-car-bik'");
    expect(read('components/NavBar.tsx')).toContain("href: '/company-car-bik'");
    expect(read('app/layout.tsx')).toContain('href="/company-car-bik"');
  });

  it('copy says USC and PRSI also apply, lists 20% and 40%, and has no accountant wording', () => {
    const client = read('app/company-car-bik/CompanyCarBikClient.tsx');
    const page = read('app/company-car-bik/page.tsx');
    expect(client).toContain('Income Tax, USC and PRSI');
    expect(client).toContain('USC and PRSI also apply on this notional pay.');
    expect(client).toContain("Estimated extra income tax{taxRate === '0.2' ? ' (at 20%)' : ' (at 40%)'}");
    expect(client).toContain("label: '40% (higher rate)'");
    expect(client).toContain("label: '20% (standard rate)'");
    expect(client).toContain('Hybrids do not get the electric-car reduction');
    expect(client + page).not.toMatch(/accountant|\bACCA\b/i);
  });

  it('shows a zero-charge note, an ignored-hybrid note, and the official 2026 example in the results', () => {
    const client = read('app/company-car-bik/CompanyCarBikClient.tsx');
    expect(client).toContain('There is no Benefit in Kind to tax on these figures.');
    expect(client).toContain('The electric-car reduction is not applied, because hybrids');
    expect(client).toContain('€3,150 of notional pay');
    expect(client).toContain('(no temporary reduction for category E)');
  });

  it('uses labelled text inputs with phone keypad hints, stacks the form on small screens, and announces results', () => {
    const client = read('app/company-car-bik/CompanyCarBikClient.tsx');
    expect(client).toContain('<CalculatorInput');
    expect(client).not.toContain('type="number"');
    expect(client).toContain('inputMode="numeric"');
    expect(client).toContain('className="card grid gap-4 md:grid-cols-2"');
    expect(client).toContain('aria-live="polite"');
    const input = read('components/CalculatorInput.tsx');
    expect(input).toContain('htmlFor={inputId}');
    expect(input).toContain('aria-describedby={hintId}');
    expect(input).toContain('py-3');
    expect(input).toContain("inputMode = 'decimal'");
  });
});
