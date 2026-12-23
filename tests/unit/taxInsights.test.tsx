import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateNetIncome } from '@/lib/taxEngine';
import {
  BUDGET_COMPARISON_SALARIES,
  buildBudget2027ImpactTable,
  buildEffectiveVsMarginalCurve,
  calculateTaxInsightSnapshot,
  compareBudget2027Insight,
  type TaxInsightProfile,
  type TaxInsightYear,
} from '@/lib/taxInsights';
import { buildTaxInsightsBreadcrumbJsonLd, buildTaxInsightsFaq } from '@/lib/taxInsightsFaq';
import EffectiveTaxRateIrelandPage from '@/app/effective-tax-rate-ireland/page';
import sitemap, { SITEMAP_LASTMOD, SITEMAP_PATHS } from '@/app/sitemap';

const PROFILES: TaxInsightProfile[] = ['single', 'married-one', 'married-two'];
const SAMPLE_SALARIES = [30000, 50000, 75000, 100000, 150000];
const YEARS: TaxInsightYear[] = [2026, 2027];

describe('lib/taxInsights engine consistency', () => {
  it('matches calculateNetIncome exactly across salaries, profiles, and 2026/2027 tax years', () => {
    for (const taxYear of YEARS) {
      for (const profile of PROFILES) {
        for (const income of SAMPLE_SALARIES) {
          const snap = calculateTaxInsightSnapshot({ income, profile, taxYear });
          const direct = calculateNetIncome({
            income: profile === 'married-two' ? income / 2 : income,
            period: 'annual',
            maritalStatus: profile === 'single' ? 'single' : 'married',
            ...(profile === 'married-two' ? { spouseIncome: income / 2 } : {}),
            taxYear,
          });

          expect(snap.grossIncome).toBe(income);
          expect(snap.incomeTax).toBeCloseTo(direct.payeAfterCredits, 2);
          expect(snap.usc).toBeCloseTo(direct.uscTotal, 2);
          expect(snap.prsi).toBeCloseTo(direct.prsi, 2);
          expect(snap.totalTax).toBeCloseTo(direct.totalTax, 2);
          expect(snap.netAnnual).toBeCloseTo(direct.netAnnual, 2);
          expect(snap.effectiveRatePct).toBeCloseTo((direct.totalTax / income) * 100, 2);
        }
      }
    }
  });

  it('supports explicit custom spouseIncome for married-two profile', () => {
    const comp = compareBudget2027Insight({
      income: 70000,
      spouseIncome: 35000,
      profile: 'married-two',
    });
    const direct26 = calculateNetIncome({
      income: 70000,
      spouseIncome: 35000,
      period: 'annual',
      maritalStatus: 'married',
      taxYear: 2026,
    });
    const direct27 = calculateNetIncome({
      income: 70000,
      spouseIncome: 35000,
      period: 'annual',
      maritalStatus: 'married',
      taxYear: 2027,
    });

    expect(comp.grossIncome).toBe(105000);
    expect(comp.y2026.netAnnual).toBeCloseTo(direct26.netAnnual, 2);
    expect(comp.y2027.netAnnual).toBeCloseTo(direct27.netAnnual, 2);
    expect(comp.takeHomeDiffAnnual).toBeCloseTo(direct27.netAnnual - direct26.netAnnual, 1);
  });

  it('keeps effectiveRatePct <= marginalRatePct and bounded in [0, 100] across €20k–€150k', () => {
    for (const taxYear of YEARS) {
      for (const profile of PROFILES) {
        const curve = buildEffectiveVsMarginalCurve(profile, taxYear);
        expect(curve.length).toBeGreaterThanOrEqual(10);
        for (const pt of curve) {
          expect(pt.effectiveRatePct).toBeGreaterThanOrEqual(0);
          expect(pt.effectiveRatePct).toBeLessThanOrEqual(100);
          expect(pt.marginalRatePct).toBeGreaterThanOrEqual(0);
          expect(pt.marginalRatePct).toBeLessThanOrEqual(100);
          expect(pt.effectiveRatePct).toBeLessThanOrEqual(pt.marginalRatePct);
          expect(pt.incomeTaxPct + pt.uscPct + pt.prsiPct + pt.takeHomePct).toBeCloseTo(100, 0);
        }
      }
    }
  });

  it('builds the 7-row Budget 2027 impact table for each profile', () => {
    for (const profile of PROFILES) {
      const rows = buildBudget2027ImpactTable(profile);
      expect(rows.map((r) => r.grossIncome)).toEqual([...BUDGET_COMPARISON_SALARIES]);
      for (const r of rows) {
        expect(r.takeHomeDiffAnnual).toBeCloseTo(r.y2027.netAnnual - r.y2026.netAnnual, 1);
      }
    }
  });

  it('handles zero, negative, and non-finite inputs safely', () => {
    for (const bad of [0, -5000, Number.NaN, Number.POSITIVE_INFINITY]) {
      const snap = calculateTaxInsightSnapshot({
        income: bad,
        profile: 'single',
        taxYear: 2027,
      });
      expect(snap.grossIncome).toBe(0);
      expect(snap.totalTax).toBe(0);
      expect(snap.netAnnual).toBe(0);
      expect(snap.effectiveRatePct).toBe(0);
      expect(snap.marginalRatePct).toBe(0);
    }
  });
});

describe('/effective-tax-rate-ireland SSR, JSON-LD, sitemap & guardrails', () => {
  const html = renderToStaticMarkup(<EffectiveTaxRateIrelandPage />);

  it('renders interactive insights, SVG curve, Budget 2027 table, provisional status and disclaimer', () => {
    expect(html).toContain('Irish tax insights: Budget 2027 impact');
    expect(html).toContain('What Budget 2027 does to your taxes');
    expect(html).toContain('Effective vs marginal tax rate across Irish salaries');
    expect(html).toContain('<svg');
    expect(html).toContain('Legislative status: Finance (No. 2) Act 2026');
    expect(html).toContain('The 2027 Income Tax and USC');
    expect(html).not.toContain('remain provisional');
    expect(html).toContain('Estimate only, not tax advice.');
  });

  it('includes valid FAQPage, BreadcrumbList and WebApplication JSON-LD', () => {
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
      (m) => JSON.parse(m[1]),
    );
    const faqLd = scripts.find((s) => s['@type'] === 'FAQPage');
    const breadLd = scripts.find((s) => s['@type'] === 'BreadcrumbList');
    const appLd = scripts.find((s) => s['@type'] === 'WebApplication');

    expect(faqLd).toBeDefined();
    expect(faqLd.mainEntity.length).toBe(buildTaxInsightsFaq().length);
    expect(breadLd).toEqual(buildTaxInsightsBreadcrumbJsonLd());
    expect(appLd).toBeDefined();
    expect(appLd.url).toBe('https://myirishtax.com/effective-tax-rate-ireland');
  });

  it('links cleanly to related Irish tax pages and is listed in app/sitemap.ts', () => {
    for (const href of [
      'href="/"',
      'href="/budget-2027"',
      'href="/marginal-tax-rate-ireland"',
      'href="/exit-tax-ireland"',
      'href="/capital-gains-tax-calculator"',
    ]) {
      expect(html).toContain(href);
    }

    expect(SITEMAP_PATHS).toContain('/effective-tax-rate-ireland');
    expect(SITEMAP_LASTMOD['/effective-tax-rate-ireland']).toBe('2026-12-22');
    const entries = sitemap();
    expect(entries.some((e) => e.url === 'https://myirishtax.com/effective-tax-rate-ireland')).toBe(
      true,
    );
  });

  it('passes guardrails: zero personal names, zero phone numbers, zero ACCA/accountant claims', () => {
    const lower = html.toLowerCase();
    for (const forbidden of [
      'aleksander',
      'aleks',
      'canchaya',
      'mcallen',
      '760 4985',
      '7604985',
      'acca',
      'chartered accountant',
    ]) {
      expect(lower).not.toContain(forbidden);
    }
  });
});
