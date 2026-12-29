import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import EmergencyTaxPage, { metadata as etMeta } from '@/app/emergency-tax-ireland/page';
import PayeRefundCheckPage, { metadata as prMeta } from '@/app/paye-refund-check/page';
import { EMERGENCY_TAX_FAQ } from '@/lib/aeEmergencyFaq';
import { PAYE_REFUND_CHECK_FAQ } from '@/lib/payeRefundFaq-new-version';
import sitemap from '@/app/sitemap';

const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
const count = (s: string, re: RegExp) => (s.match(re) || []).length;
const faqPages = (html: string) => count(html, /"@type":"FAQPage"/g);

const et = renderToStaticMarkup(<EmergencyTaxPage />);
const pr = renderToStaticMarkup(<PayeRefundCheckPage />);

describe('January 2027 PAYE articles A (new version): emergency tax refresh', () => {
  it('keeps its metadata and canonical', () => {
    expect(etMeta.alternates?.canonical).toBe('/emergency-tax-ireland');
    expect(String(etMeta.title)).toContain('Emergency tax in Ireland');
  });
  it('has one h1 and one main landmark', () => {
    expect(count(et, /<h1[\s>]/g)).toBe(1);
    expect(count(et, /<main[\s>]/g)).toBe(1);
  });
  it('adds the 2027 emergency figures from Revenue emergency rates table', () => {
    expect(et).toContain('€894.24');
    expect(et).toContain('€846.16');
    expect(et).toContain('€46,500');
    expect(et).toContain('8% for both 2026 and 2027');
    expect(et).toContain('emergency-rates.pdf');
    expect(et).not.toContain('USC is a flat 8% on all your pay (2026)');
  });
  it('2027 weekly band is the single 2027 band divided by 52, as Revenue rounds it', () => {
    expect((46500 / 52).toFixed(2)).toBe('894.23');
    // Revenue publishes €894.24 (rounded up from €894.2307...).
    expect(Math.ceil((46500 / 52) * 100) / 100).toBe(894.24);
  });
  it('keeps the existing FAQ as the only FAQPage, with the 2026 and 2027 USC wording', () => {
    expect(faqPages(et)).toBe(1);
    expect(EMERGENCY_TAX_FAQ).toHaveLength(4);
    expect(EMERGENCY_TAX_FAQ.map((f) => f.a).join(' ')).toContain('8% (2026 and 2027)');
  });
  it('makes no Budget 2027 legal-status claim', () => {
    expect(et).not.toMatch(/not law yet|Finance \(No\. 2\) Act/i);
  });
});

describe('January 2027 PAYE articles A (new version): PAYE refund check refresh', () => {
  it('keeps its metadata and canonical', () => {
    expect(prMeta.alternates?.canonical).toBe('/paye-refund-check');
  });
  it('has one h1 and one main landmark', () => {
    expect(count(pr, /<h1[\s>]/g)).toBe(1);
    expect(count(pr, /<main[\s>]/g)).toBe(1);
  });
  it('adds the current-year section, the 2022 deadline and the first FAQ', () => {
    expect(pr).toContain('Manage your tax for the');
    expect(pr).toContain('The deadline for a 2022 claim is 31 December 2026.');
    expect(pr).not.toContain('was 31 December 2026');
    expect(PAYE_REFUND_CHECK_FAQ).toHaveLength(3);
    for (const f of PAYE_REFUND_CHECK_FAQ) expect(pr).toContain(f.q);
  });
  it('has exactly one FAQPage', () => {
    expect(faqPages(pr)).toBe(1);
  });
  it('keeps the date-aware claim years and links only to live routes', () => {
    expect(read('app/paye-refund-check/page.tsx')).toContain('refundYears(new Date().getFullYear())');
    const hrefs = [...pr.matchAll(/href="(\/[^"#?]*)[^"]*"/g)].map((m) => m[1]);
    for (const h of new Set(hrefs)) {
      if (h === '/') continue;
      expect(fs.existsSync(path.join(root, 'app', h.slice(1), 'page.tsx'))).toBe(true);
    }
    expect(pr).not.toContain('href="/tax-calculator"');
  });
  it('makes no Budget 2027 legal-status claim', () => {
    expect(pr).not.toMatch(/not law yet|Finance \(No\. 2\) Act/i);
  });
});

describe('January 2027 PAYE articles A (new version): sitemap', () => {
  it('both pages stay in the sitemap', () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain('https://myirishtax.com/emergency-tax-ireland');
    expect(urls).toContain('https://myirishtax.com/paye-refund-check');
  });
  it('no personal names', () => {
    for (const f of ['app/emergency-tax-ireland/page.tsx', 'app/paye-refund-check/page.tsx', 'lib/payeRefundFaq-new-version.ts', 'lib/aeEmergencyFaq.ts']) {
      expect(read(f)).not.toMatch(/Aleks|Canchaya|McAllen|accountant|ACCA/i);
    }
  });
});
