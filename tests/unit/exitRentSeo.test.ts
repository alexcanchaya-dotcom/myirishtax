import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { EXIT_TAX_FAQ, RENT_CREDIT_FAQ, RENT_CREDIT_APP } from '../../lib/exitRentSeo';

const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const exitSrc = read('app/exit-tax-ireland/page.tsx');
const rentSrc = read('app/rent-tax-credit/RentTaxCreditClient.tsx');
const all = JSON.stringify([EXIT_TAX_FAQ, RENT_CREDIT_FAQ, RENT_CREDIT_APP]);

describe('exit tax + rent credit SEO (new version)', () => {
  it('both pages render the FAQ component (FAQPage JSON-LD) and rent credit adds WebApplication JSON-LD', () => {
    expect(exitSrc).toContain('<Faq items={EXIT_TAX_FAQ}');
    expect(rentSrc).toContain('<Faq items={RENT_CREDIT_FAQ}');
    expect(rentSrc).toContain('<WebAppJsonLd {...RENT_CREDIT_APP} />');
    expect(RENT_CREDIT_APP.path).toBe('/rent-tax-credit');
  });

  it('exit tax FAQ keeps the Bill caveat and page figures', () => {
    expect(EXIT_TAX_FAQ).toHaveLength(4);
    const t = JSON.stringify(EXIT_TAX_FAQ);
    for (const s of ['38%', '35%', '1 January 2027', 'Finance (No. 2) Act 2026', 'signed into law on 22 December 2026', 'Every 8 years', 'Form 11']) expect(t).toContain(s);
  });

  it('rent credit FAQ matches page figures and deadlines', () => {
    expect(RENT_CREDIT_FAQ).toHaveLength(4);
    const t = JSON.stringify(RENT_CREDIT_FAQ);
    for (const s of ['€1,000', '€2,000', '€500', '31 December 2026', '31 December 2027', 'non-refundable']) expect(t).toContain(s);
    for (const s of ['€1,000', '€2,000', '31 December 2026', 'non-refundable']) expect(rentSrc).toContain(s);
  });

  it('adds internal links to existing sibling routes', () => {
    for (const h of ['/capital-gains-tax-calculator', '/budget-2027']) expect(exitSrc).toContain('href="' + h + '"');
    for (const h of ['/paye-refund-check', '/']) expect(rentSrc).toContain('href="' + h + '"');
    for (const r of ['capital-gains-tax-calculator', 'budget-2027', 'paye-refund-check']) expect(existsSync(join(root, 'app', r))).toBe(true);
  });

  it('no personal names or professional-review claims', () => {
    const txt = (all + exitSrc + rentSrc).toLowerCase();
    expect(txt).not.toMatch(/aleksander|canchaya|mcallen|\balex\b/);
    expect(txt).not.toMatch(/\bacca\b|accountant/);
  });
});
