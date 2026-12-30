/**
 * new version — 2027 PAYE / USC / PRSI tax-year banner + Budget 2027 calculator-rate audit.
 * Read-only against main's real exports and page sources. Does not change any calculator.
 */
import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TaxYear2027Banner, TAX_YEAR_2027_BANNER_LABEL } from '@/components/TaxYear2027Banner-new-version';
import {
  getTaxYearConfig,
  getDefaultTaxYear,
  isTaxYearAvailable,
  isSingleOnlyYear,
  listSupportedYears,
  CURRENT_TAX_YEAR,
} from '@/lib/config/taxYearConfig';
import { BUDGET_2027 } from '@/lib/config/taxYear2027';
import { calculateNetIncome } from '@/lib/taxEngine';
import { RENT_A_ROOM_YEARS, RENT_A_ROOM_LIMIT } from '@/lib/rentARoom';
import { MARGINAL_YEAR } from '@/lib/marginalRate';
import RentTaxCredit from '@/app/rent-tax-credit/RentTaxCreditClient';

const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
const html = renderToStaticMarkup(React.createElement(TaxYear2027Banner));

describe('TaxYear2027Banner (new version)', () => {
  it('renders an accessible region labelled "2027 Irish tax year notice"', () => {
    expect(html).toContain('role="region"');
    expect(html).toContain(`aria-label="${TAX_YEAR_2027_BANNER_LABEL}"`);
    expect(TAX_YEAR_2027_BANNER_LABEL).toBe('2027 Irish tax year notice');
  });

  it('states the Budget 2027 / Finance (No. 2) Act 2026 wording and the 1 January 2027 start', () => {
    expect(html).toContain('2027 Irish PAYE, USC and PRSI rates');
    expect(html).toContain('Budget 2027 / Finance (No. 2) Act 2026');
    expect(html).toContain(`effective ${BUDGET_2027.startDate}`);
    expect(BUDGET_2027.startDate).toBe('1 January 2027');
  });

  it('links only to live pages: /budget-2027 and /effective-tax-rate-ireland', () => {
    expect(html).toContain('href="/budget-2027"');
    expect(html).toContain('href="/effective-tax-rate-ireland"');
    expect(fs.existsSync(path.join(root, 'app/budget-2027/page.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'app/effective-tax-rate-ireland/page.tsx'))).toBe(true);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.sort()).toEqual(['/budget-2027', '/effective-tax-rate-ireland']);
  });

  it('is mobile-friendly and uses the MyIrishTax palette', () => {
    expect(html).toContain('sm:flex-row');
    expect(html).toContain('bg-brand-50');
    expect(html).toContain('text-brand-700');
  });

  it('has zero personal names, phone numbers or accountant / clinician claims', () => {
    const src = read('components/TaxYear2027Banner-new-version.tsx');
    for (const text of [html, src]) {
      expect(text).not.toMatch(/Aleks|Aleksander|Canchaya|McAllen/i);
      expect(text).not.toMatch(/\+353|\b\d{3}[ -]\d{3}[ -]\d{4}\b/);
      expect(text).not.toMatch(/ACCA|accountant|clinician/i);
    }
  });

  it('is not mounted in app/layout.tsx in this draft (layout is touched by parked PR #145)', () => {
    expect(read('app/layout.tsx')).not.toContain('TaxYear2027Banner');
  });
});

describe('Budget 2027 rate table and engine parity (main exports)', () => {
  it('supports 2027 and lists it alongside earlier years', () => {
    expect(BUDGET_2027.status).toBe('confirmed');
    expect(isTaxYearAvailable(2027)).toBe(true);
    expect(listSupportedYears()).toContain(2027);
    expect(isSingleOnlyYear(2027)).toBe(false);
  });

  it('2027 differs from 2026 exactly where Budget 2027 changed bands, credits, USC and PRSI', () => {
    const y26 = getTaxYearConfig(2026);
    const y27 = getTaxYearConfig(2027);
    expect(y27.year).toBe(2027);
    // Standard rate band (single / married)
    expect(y26.incomeTaxBandsSingle[0].upTo).toBe(44000);
    expect(y27.incomeTaxBandsSingle[0].upTo).toBe(46500);
    expect(y26.incomeTaxBandsMarried[0].upTo).toBe(53000);
    expect(y27.incomeTaxBandsMarried[0].upTo).toBe(55500);
    // Rates unchanged at 20% / 40%
    expect(y27.incomeTaxBandsSingle.map((b) => b.rate)).toEqual(y26.incomeTaxBandsSingle.map((b) => b.rate));
    // Credits
    expect(y27.credits.personal).toBe(2125);
    expect(y27.credits.paye).toBe(2125);
    expect(y26.credits.personal).toBe(2000);
    expect(y27.earnedIncomeCredit).toBe(2125);
    expect(y27.homeCarer.max).toBe(2050);
    expect(y27.marriedSecondEarnerIncrease).toBe(37500);
    // USC 2% band ceiling
    expect(y26.uscBands[1].upTo).toBe(28700);
    expect(y27.uscBands[1].upTo).toBe(30300);
    // Class A PRSI: 4.35% from Jan 2027, 4.5% from Oct 2027
    expect(y27.prsiRate).toBe(0.0435);
    expect(y27.prsiRateChanges).toEqual([{ fromMonth: 10, rate: 0.045 }]);
  });

  it('engine output for the same single earner differs between 2026 and 2027', () => {
    const base = { income: 45000, period: 'annual' as const, maritalStatus: 'single' as const };
    const r26 = calculateNetIncome({ ...base, taxYear: 2026 });
    const r27 = calculateNetIncome({ ...base, taxYear: 2027 });
    expect(r27.netAnnual).not.toBeNull();
    expect(r27.netAnnual).not.toBe(r26.netAnnual);
    expect(r27.credits).toBe(4250);
    expect(r26.credits).toBe(4000);
  });
});

describe('Calculator-by-calculator 2027 support audit (main sources)', () => {
  it('site default tax year on main is 2026 (CURRENT_TAX_YEAR), 2027 is selectable', () => {
    expect(CURRENT_TAX_YEAR).toBe(2026);
    expect(getDefaultTaxYear()).toBe(2026);
  });

  it('/ (PAYE take-home) offers every supported year including 2027, defaulting to 2026', () => {
    const home = read('app/HomeClient.tsx');
    expect(home).toContain('listSupportedYears()');
    expect(home).toContain('useState<number>(getDefaultTaxYear())');
    expect(home).toContain('options={years.map(');
  });

  it('/budget-2027 compares 2026 vs 2027 with the Budget 2027 compare component', () => {
    expect(read('app/budget-2027/page.tsx')).toContain('Budget2027Compare');
  });

  it('/effective-tax-rate-ireland supports 2026 and 2027 and opens on 2027', () => {
    const c = read('app/effective-tax-rate-ireland/TaxInsightsClient.tsx');
    expect(c).toContain('useState<TaxInsightYear>(2027)');
    expect(c).toContain('[2026, 2027]');
  });

  it('/rent-a-room-relief supports 2027 (€16,000 limit) but defaults to 2026', () => {
    expect(RENT_A_ROOM_YEARS).toContain(2027);
    expect(RENT_A_ROOM_LIMIT[2027]).toBe(16000);
    expect(read('app/rent-a-room-relief/RentARoomClient.tsx')).toContain('useState(2026)');
  });

  it('/rent-tax-credit year selector agrees with its configured rates, with or without 2027', () => {
    const c = read('app/rent-tax-credit/RentTaxCreditClient.tsx');
    const table = c.match(/const RENT_CREDIT_RATES[^=]*=\s*\{([\s\S]*?)\n\};/);
    expect(table).not.toBeNull();
    const rates = new Map<number, { single: number; jointly: number }>();
    for (const m of table![1].matchAll(/(\d{4}):\s*\{\s*single:\s*(\d+),\s*jointly:\s*(\d+)\s*\}/g)) {
      rates.set(Number(m[1]), { single: Number(m[2]), jointly: Number(m[3]) });
    }
    // Read the years the page actually offers.
    const page = renderToStaticMarkup(React.createElement(RentTaxCredit));
    const offered = [...page.matchAll(/<option[^>]*value="(\d{4})"[^>]*>(\d{4}) tax year<\/option>/g)].map((m) => {
      expect(m[1]).toBe(m[2]);
      return Number(m[1]);
    });
    expect(offered.length).toBeGreaterThan(0);
    expect(offered).toEqual([...rates.keys()]);
    for (const year of [2022, 2023, 2024, 2025, 2026]) expect(offered).toContain(year);
    expect(rates.get(2026)).toEqual({ single: 1000, jointly: 2000 });
    // Before 2027 is added to the page this remains a known gap; once it is offered, it must use Budget 2027.
    if (offered.includes(2027)) {
      expect(rates.get(2027)).toEqual({
        single: BUDGET_2027.credits.rentSingle,
        jointly: BUDGET_2027.credits.rentCouple,
      });
    }
    expect(BUDGET_2027.credits.rentSingle).toBe(1150);
    expect(BUDGET_2027.credits.rentCouple).toBe(2300);
  });

  it('GAP (by design on main): /contractor-calculator stays on 2026 and earlier', () => {
    const c = read('app/contractor-calculator/ContractorCalculatorClient.tsx');
    expect(c).toContain('listSupportedYears().filter((y) => y <= 2026)');
  });

  it('GAP: /redundancy-calculator works out tax at CURRENT_TAX_YEAR (2026) rates', () => {
    expect(read('lib/redundancy2025.ts')).toContain('raw.taxYear ?? CURRENT_TAX_YEAR');
  });

  it('/marginal-tax-rate-ireland is a 2026 guide (MARGINAL_YEAR 2026) linking to /budget-2027', () => {
    expect(MARGINAL_YEAR).toBe(2026);
    expect(read('app/marginal-tax-rate-ireland/page.tsx')).toContain('<Budget2027Link');
  });

  it('/auto-enrolment-calculator models scheme year 1 = 2026', () => {
    expect(read('app/auto-enrolment-calculator/AutoEnrolmentCalculatorClient.tsx')).toContain('currentYear: 2026');
  });
});
