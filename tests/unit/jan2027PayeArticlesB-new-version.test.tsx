import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import Budget2027Page from '@/app/budget-2027/page';
import TaxCreditsReliefsIrelandPage, { metadata as tcMeta } from '@/app/tax-credits-reliefs-ireland/page';
import { BUDGET_2027_FAQ } from '@/lib/budgetSecondIncomeFaq';
import { BUDGET_2027_FAQ_WITH_JANUARY_2027_PAYE, JANUARY_2027_PAYE_FAQ } from '@/lib/january2027PayeFaq-new-version';
import { TAX_CREDITS_RELIEFS_FAQ } from '@/lib/taxCreditsReliefsFaq-new-version';
import { buildBudgetTable } from '@/lib/budget/budgetTable';
import { calculateTaxInsightSnapshot } from '@/lib/taxInsights';
import sitemap, { SITEMAP_LASTMOD } from '@/app/sitemap';
import { refundYears } from '@/lib/refundYears';

const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
const count = (s: string, re: RegExp) => (s.match(re) || []).length;
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const b = renderToStaticMarkup(<Budget2027Page />);
const bt = text(b);
const tc = renderToStaticMarkup(<TaxCreditsReliefsIrelandPage />);
const tct = text(tc);

function internalLinksOk(html: string) {
  const hrefs = [...html.matchAll(/href="(\/[^"#?]*)[^"]*"/g)].map((m) => m[1]).filter((h) => !h.startsWith('/_next'));
  for (const h of new Set(hrefs)) {
    if (h === '/') continue;
    expect([h, fs.existsSync(path.join(root, 'app', h.slice(1), 'page.tsx'))]).toEqual([h, true]);
  }
  expect(html).not.toContain('href="/tax-calculator"');
  expect(html).not.toContain('href="/salary-after-tax"');
}

describe('January 2027 PAYE articles B (new version): /budget-2027', () => {
  it('has one h1, one main landmark and one FAQPage', () => {
    expect(count(b, /<h1[\s>]/g)).toBe(1);
    expect(count(b, /<main[\s>]/g)).toBe(1);
    expect(count(b, /"@type":"FAQPage"/g)).toBe(1);
  });

  it('article 2 copy sits inside "What changed", and the payslip check follows it', () => {
    const whatChanged = b.indexOf('>What changed<');
    const article2 = b.indexOf('data-testid="budget-2027-paye-changes"');
    const payslip = b.indexOf('id="january-2027-payslip-check"');
    const tryOwn = b.indexOf('>Try your own numbers<');
    expect(whatChanged).toBeGreaterThan(-1);
    expect(article2).toBeGreaterThan(whatChanged);
    expect(payslip).toBeGreaterThan(article2);
    expect(tryOwn).toBeGreaterThan(payslip);
    expect(bt).toContain('January 2027 payslip check: what to look at on your first payslip of the year');
  });

  it('uses the signed-Act wording for articles 1 and 2', () => {
    expect(count(bt, /Finance \(No\. 2\) Act 2026 \(No\. 46 of 2026\), signed on 22 December 2026/g)).toBe(2);
  });

  it('euros table matches the site calculator', () => {
    const rows = buildBudgetTable(2026, 2027).single;
    expect(rows.map((r) => Math.round(r.diffYear))).toEqual([218, 399, 676, 646, 616]);
    const eff = rows.map((r) => calculateTaxInsightSnapshot({ profile: 'single', income: r.income, taxYear: 2027 }).effectiveRatePct.toFixed(1));
    const marg = rows.map((r) => calculateTaxInsightSnapshot({ profile: 'single', income: r.income, taxYear: 2027 }).marginalRatePct.toFixed(1));
    expect(eff).toEqual(['11.6', '16.9', '24.0', '30.5', '34.9']);
    expect(marg).toEqual(['27.1', '27.4', '47.4', '52.4', '52.4']);
    for (const s of ['+€218', '+€399', '+€676', '+€646', '+€616', '11.6%', '47.4%', '52.4% marginal rate on extra pay but an effective rate of 30.5%']) {
      expect(bt).toContain(s);
    }
  });

  it('payslip checklist figures and the €45,000 worked comparison', () => {
    const r45 = buildBudgetTable(2026, 2027).single.find((r) => r.income === 45000)!;
    expect(r45.diffWeek.toFixed(2)).toBe('7.66');
    expect(bt).toContain('€7.66 a week better off in 2027 (+€399 a year)');
    for (const s of ['€46,500', '€55,500', '€50,500', '€2,125', '€30,300', '4.35% from 1 January 2027', '€1,150', '€70,044', 'My Documents']) {
      expect(bt).toContain(s);
    }
  });

  it('merges the new FAQs into the one existing list', () => {
    expect(BUDGET_2027_FAQ_WITH_JANUARY_2027_PAYE.slice(0, BUDGET_2027_FAQ.length)).toEqual(BUDGET_2027_FAQ);
    expect(JANUARY_2027_PAYE_FAQ).toHaveLength(4);
    const qs = BUDGET_2027_FAQ_WITH_JANUARY_2027_PAYE.map((f) => f.q);
    expect(new Set(qs).size).toBe(qs.length);
    for (const f of JANUARY_2027_PAYE_FAQ) {
      expect(bt).toContain(f.q);
      expect(b).toContain(JSON.stringify(f.q).slice(1, -1));
    }
  });

  it('links only to routes that exist on main', () => {
    internalLinksOk(b);
    expect(b).toContain('href="/tax-credits-reliefs-ireland"');
    expect(b).toContain('href="/?year=2027"');
  });
});

describe('January 2027 PAYE articles B (new version): /tax-credits-reliefs-ireland', () => {
  it('has metadata, canonical and share tags', () => {
    expect(tcMeta.alternates?.canonical).toBe('/tax-credits-reliefs-ireland');
    expect(String(tcMeta.title)).toBe('Irish tax credits and reliefs to check for 2026 and 2027 | MyIrishTax');
    expect(tcMeta.openGraph?.url).toBe('https://myirishtax.com/tax-credits-reliefs-ireland');
  });
  it('has one h1, one main landmark and one FAQPage', () => {
    expect(count(tc, /<h1[\s>]/g)).toBe(1);
    expect(count(tc, /<main[\s>]/g)).toBe(1);
    expect(count(tc, /"@type":"FAQPage"/g)).toBe(1);
    for (const f of TAX_CREDITS_RELIEFS_FAQ) expect(tct).toContain(f.q);
  });
  it('key figures', () => {
    for (const s of ['€1,150', '€2,300', '€1,000 a year for 2024 to 2026', '€2,125', '€2,050', '€1,900', '5 non-cash gifts', '€1,500', '€14,000', '€16,000', 'Finance (No. 2) Act 2026']) {
      expect(tct).toContain(s);
    }
  });
  it('states the 2022 deadline in a way that stays true on 31 December 2026 and on 1 January 2027', () => {
    expect(tct).toContain('The deadline for a 2022 claim is 31 December 2026, because a return must be made within four years after the end of the tax year. From 1 January 2027, 2022 can no longer be claimed.');
    expect(tc).toMatch(/<strong[^>]*>The deadline for a 2022 claim is 31 December 2026<\/strong>/);
    expect(TAX_CREDITS_RELIEFS_FAQ[0].a).toBe('Only up to 31 December 2026. A return must be made within four years after the end of the tax year, so that is the last day for a 2022 claim. From 1 January 2027, 2022 can no longer be claimed.');
    for (const t of [tct, TAX_CREDITS_RELIEFS_FAQ[0].a]) {
      expect(t).not.toContain('was 31 December 2026');
    }
  });
  it('past-years sentence names both 2026 and 2027 windows, so it is true on either side of 1 January 2027', () => {
    expect(tct).toContain('A return must be made within four years after the end of the tax year. During 2026, the past years you can still review are 2022 to 2025. During 2027, they are 2023 to 2026.');
    expect(tct).not.toContain('once 2026 has ended');
    // Matches lib/refundYears.ts: in year Y the past years are Y-4 to Y-1.
    expect(refundYears(2026)).toEqual({ first: 2022, last: 2025, expiring: 2022 });
    expect(refundYears(2027)).toEqual({ first: 2023, last: 2026, expiring: 2023 });
  });
  it('cites the enacted Finance (No. 2) Act 2026, not the Bill', () => {
    const src = read('app/tax-credits-reliefs-ireland/page.tsx');
    expect(src).toContain('https://data.oireachtas.ie/ie/oireachtas/act/2026/46/eng/enacted/a4626.pdf');
    expect(src).not.toContain('bill/2026/98');
  });
  it('links down to the existing guides, all live on main', () => {
    internalLinksOk(tc);
    for (const h of ['/rent-tax-credit', '/budget-2027', '/small-benefit-exemption', '/rent-a-room-relief', '/paye-refund-check']) {
      expect(tc).toContain(`href="${h}"`);
    }
  });
  it('is in the sitemap and reachable by a normal internal link', () => {
    expect(sitemap().map((e) => e.url)).toContain('https://myirishtax.com/tax-credits-reliefs-ireland');
    expect(SITEMAP_LASTMOD['/tax-credits-reliefs-ireland']).toBe('2026-12-29');
    const sources = ['app/budget-2027/page.tsx', 'components/budget/January2027PayslipCheck-new-version.tsx', 'app/small-benefit-exemption/page.tsx'];
    expect(sources.some((f) => read(f).includes('href="/tax-credits-reliefs-ireland"'))).toBe(true);
    expect(read('app/small-benefit-exemption/page.tsx')).toContain('href="/tax-credits-reliefs-ireland"');
  });
  it('no personal names or professional-review claims', () => {
    for (const f of [
      'app/tax-credits-reliefs-ireland/page.tsx',
      'components/budget/Budget2027PayeChanges-new-version.tsx',
      'components/budget/January2027PayslipCheck-new-version.tsx',
      'lib/january2027PayeFaq-new-version.ts',
      'lib/taxCreditsReliefsFaq-new-version.ts',
    ]) {
      expect(read(f)).not.toMatch(/Aleks|Canchaya|McAllen|accountant|ACCA/i);
    }
  });
});
