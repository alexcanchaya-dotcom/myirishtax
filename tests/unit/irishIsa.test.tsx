import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IRISH_SIA_RULES, compareIrishIsaWrappers } from '@/lib/irishIsa';
import { IRISH_ISA_FAQ } from '@/lib/irishIsaFaq';
import SavingsAndInvestmentAccountIrelandPage from '@/app/savings-and-investment-account-ireland/page';
import sitemap, { SITEMAP_PATHS } from '@/app/sitemap';

const readRepo = (rel: string) => fs.readFileSync(path.join(__dirname, '..', '..', rel), 'utf8');

describe('Irish ISA / Savings & Investment Account (SIA) calculation engine', () => {
  it('applies 0% tax when account stays under the €50,000 threshold', () => {
    const r = compareIrishIsaWrappers({
      initialAmount: 5000,
      annualContribution: 3000,
      years: 8,
      annualReturnPct: 5,
      etfExitTaxRate: IRISH_SIA_RULES.etfExitTax2027Bill,
      cgtRate: IRISH_SIA_RULES.cgtRateFromOct2026,
      includeCgtExemption: true,
    });

    expect(r.totalContributed).toBe(5000 + 3000 * 7);
    expect(r.sia.totalTaxPaid).toBe(0);
    expect(r.sia.firstYearAboveThreshold).toBeNull();
    expect(r.sia.yearsTaxFree).toBe(8);
    expect(r.sia.finalNetValue).toBeCloseTo(r.grossValueNoTax, 4);
    expect(r.sia.finalNetValue).toBeGreaterThan(r.etf.finalNetValue);
    expect(r.sia.finalNetValue).toBeGreaterThan(r.directShares.finalNetValue);
  });

  it('applies 1% annual flat tax only on value above €50,000', () => {
    const r = compareIrishIsaWrappers({
      initialAmount: 12000,
      annualContribution: 12000,
      years: 10,
      annualReturnPct: 6,
      etfExitTaxRate: 0.35,
      cgtRate: 0.31,
      includeCgtExemption: true,
    });

    expect(r.cappedByAnnualLimit).toBe(false);
    expect(r.totalContributed).toBe(120000);
    expect(r.sia.firstYearAboveThreshold).not.toBeNull();
    expect(r.sia.firstYearAboveThreshold!).toBeGreaterThan(1);
    expect(r.sia.totalTaxPaid).toBeGreaterThan(0);
    expect(r.sia.finalNetValue).toBeLessThan(r.grossValueNoTax);
  });

  it('enforces the €12,000 annual contribution cap for like-for-like comparison', () => {
    const r = compareIrishIsaWrappers({
      initialAmount: 25000,
      annualContribution: 18000,
      years: 5,
      annualReturnPct: 6,
      etfExitTaxRate: 0.38,
      cgtRate: 0.31,
      includeCgtExemption: true,
    });

    expect(r.cappedByAnnualLimit).toBe(true);
    expect(r.effectiveInitialAmount).toBe(12000);
    expect(r.effectiveAnnualContribution).toBe(12000);
    expect(r.totalContributed).toBe(60000);
  });

  it('triggers 8-year deemed disposal on outside-account ETF when held over 8 years', () => {
    const r10 = compareIrishIsaWrappers({
      initialAmount: 10000,
      annualContribution: 0,
      years: 10,
      annualReturnPct: 7,
      etfExitTaxRate: 0.38,
      cgtRate: 0.31,
      includeCgtExemption: true,
    });

    expect(r10.etf.deemedDisposalEvents).toBe(1);
    // 8-year deemed disposal drag reduces compounding vs a single 38% exit at year 10
    const singleExitNet = r10.grossValueNoTax - (r10.grossValueNoTax - 10000) * 0.38;
    expect(r10.etf.finalNetValue).toBeLessThan(singleExitNet);
  });

  it('applies €1,270 CGT annual exemption when enabled and €0 when disabled', () => {
    const withEx = compareIrishIsaWrappers({
      initialAmount: 10000,
      annualContribution: 0,
      years: 5,
      annualReturnPct: 6,
      etfExitTaxRate: 0.35,
      cgtRate: 0.31,
      includeCgtExemption: true,
    });
    const noEx = compareIrishIsaWrappers({
      initialAmount: 10000,
      annualContribution: 0,
      years: 5,
      annualReturnPct: 6,
      etfExitTaxRate: 0.35,
      cgtRate: 0.31,
      includeCgtExemption: false,
    });

    expect(withEx.directShares.exemptionUsed).toBe(1270);
    expect(noEx.directShares.exemptionUsed).toBe(0);
    expect(noEx.directShares.totalTaxPaid - withEx.directShares.totalTaxPaid).toBeCloseTo(
      1270 * 0.31,
      2,
    );
  });

  it('handles zero contributions and zero return safely without NaN', () => {
    const r = compareIrishIsaWrappers({
      initialAmount: 0,
      annualContribution: 0,
      years: 10,
      annualReturnPct: 0,
      etfExitTaxRate: 0.35,
      cgtRate: 0.31,
      includeCgtExemption: true,
    });

    expect(r.sia.finalNetValue).toBe(0);
    expect(r.etf.finalNetValue).toBe(0);
    expect(r.directShares.finalNetValue).toBe(0);
    expect(Number.isNaN(r.sia.effectiveTaxOnGain)).toBe(false);
  });
});

describe('Irish ISA / SIA page SSR, JSON-LD, sitemap and guardrails', () => {
  const html = renderToStaticMarkup(React.createElement(SavingsAndInvestmentAccountIrelandPage));

  it('renders official Finance (No. 2) Bill 2026 figures and enacted-vs-proposed status clearly', () => {
    expect(html).toContain('1 July 2027');
    expect(html).toContain('€12,000');
    expect(html).toContain('€50,000');
    expect(html).toContain('1% flat annual tax');
    expect(html).toContain('Finance (No. 2) Act 2026 (No. 46 of 2026)');
    expect(html).toContain('Rules today (until the account launches on 1 July 2027)');
    // The account itself is not open yet: never overstated as available now.
    expect(html).toContain('The account itself is not available yet');
    expect(html).toContain('now law but not yet in operation');
    expect(html).not.toContain('proposed in the Bill and not yet in force');
    expect(html).not.toMatch(/Aleksander|Canchaya|McAllen|ACCA|accountant/i);
    expect(html).toContain('Estimate only, not tax');
    expect(html).toContain('data-testid="irish-isa-calculator"');
    expect(html).toContain('data-testid="sia-status-banner"');
  });

  it('embeds valid FAQPage, WebApplication and BreadcrumbList JSON-LD', () => {
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
      (m) => JSON.parse(m[1]),
    );
    const types = scripts.map((s) => s['@type']);
    expect(types).toContain('FAQPage');
    expect(types).toContain('WebApplication');
    expect(types).toContain('BreadcrumbList');

    const faqLd = scripts.find((s) => s['@type'] === 'FAQPage');
    expect(faqLd.mainEntity).toHaveLength(IRISH_ISA_FAQ.length);
    expect(IRISH_ISA_FAQ.length).toBeGreaterThanOrEqual(5);
  });

  it('links to key internal investment and Budget 2027 routes and official primary sources', () => {
    for (const href of [
      'href="/exit-tax-ireland"',
      'href="/capital-gains-tax-calculator"',
      'href="/cgt-payment-deadlines-ireland"',
      'href="/budget-2027"',
    ]) {
      expect(html).toContain(href);
    }
    expect(html).toContain('https://www.gov.ie/en/department-of-finance/press-releases/department-of-finance-publishes-finance-bill-no2-2026/');
    expect(html).toContain('https://www.oireachtas.ie/en/bills/bill/2026/98/');
  });

  it('is included in sitemap.ts and sitemap() output', () => {
    expect(SITEMAP_PATHS).toContain('/savings-and-investment-account-ireland');
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain('https://myirishtax.com/savings-and-investment-account-ireland');
  });

  it('never exports non-route symbols from page.tsx and obeys brand/name/ACCA guardrails', () => {
    const files = [
      readRepo('lib/irishIsa.ts'),
      readRepo('lib/irishIsaFaq.ts'),
      readRepo('app/savings-and-investment-account-ireland/IrishIsaCalculator.tsx'),
      readRepo('app/savings-and-investment-account-ireland/page.tsx'),
    ];
    expect(files[3]).not.toMatch(/export const IRISH_ISA_FAQ/);
    for (const src of files) {
      expect(src).not.toMatch(/Aleksander|\bAleks\b|Canchaya|McAllen|85 760 4985|accountant|\bACCA\b|guaranteed/i);
    }
  });
});
