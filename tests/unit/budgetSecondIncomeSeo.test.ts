import fs from 'fs';
import path from 'path';
import { BUDGET_2027_FAQ, SECOND_INCOME_FAQ } from '@/lib/budgetSecondIncomeFaq';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('budget-2027 + second-income-form-12 SEO patch', () => {
  const b27 = read('app/budget-2027/page.tsx');
  const si = read('app/second-income-form-12/page.tsx');
  const lib = read('lib/budgetSecondIncomeFaq.ts');

  it('budget-2027 renders FAQ (FAQPage JSON-LD) and WebApplication JSON-LD', () => {
    // January 2027 PAYE articles (new version) merge extra questions into the same single FAQ list.
    expect(b27).toContain('<Faq items={BUDGET_2027_FAQ} />');
    expect(b27).toContain('BUDGET_2027_FAQ_WITH_JANUARY_2027_PAYE as BUDGET_2027_FAQ');
    expect(b27).toContain('<WebAppJsonLd');
    expect(b27).toContain('path="/budget-2027"');
  });

  it('second-income-form-12 renders FAQ (FAQPage JSON-LD)', () => {
    expect(si).toContain('<Faq items={SECOND_INCOME_FAQ} />');
  });

  it('FAQ data lives in lib, not exported from route files', () => {
    expect(b27).not.toMatch(/export const BUDGET_2027_FAQ/);
    expect(si).not.toMatch(/export const SECOND_INCOME_FAQ/);
    expect(BUDGET_2027_FAQ).toHaveLength(4);
    expect(SECOND_INCOME_FAQ).toHaveLength(4);
  });

  it('budget-2027 FAQ only repeats figures from main', () => {
    const txt = BUDGET_2027_FAQ.map((f) => f.a).join(' ');
    for (const s of ['1 January 2027', '4.35%', '4.5%', '€46,500', '€2,125', '€30,300', '€1,150', '€16,000', 'Bill No. 98 of 2026']) {
      expect(txt).toContain(s);
    }
  });

  it('second-income FAQ figures match the page', () => {
    const txt = SECOND_INCOME_FAQ.map((f) => f.a).join(' ');
    for (const s of ['€5,000', 'Form 11', 'Form CG1', '31 October 2026', '18 November 2026', '31 December 2026']) {
      expect(txt).toContain(s);
    }
  });

  it('budget-2027 links to CGT, exit tax and second-income pages', () => {
    expect(b27).toContain('href="/capital-gains-tax-calculator"');
    expect(b27).toContain('href="/exit-tax-ireland"');
    expect(b27).toContain('href="/second-income-form-12"');
  });

  it('second-income-form-12 links to CGT calculator, CGT deadlines, PAYE refund check and Budget 2027', () => {
    expect(si).toContain('href="/capital-gains-tax-calculator"');
    expect(si).toContain('href="/cgt-payment-deadlines-ireland"');
    expect(si).toContain('href="/paye-refund-check"');
    expect(si).toContain('href="/budget-2027"');
  });

  it('linked routes exist', () => {
    for (const r of [
      'capital-gains-tax-calculator',
      'cgt-payment-deadlines-ireland',
      'exit-tax-ireland',
      'paye-refund-check',
      'second-income-form-12',
      'budget-2027',
    ]) {
      expect(fs.existsSync(path.join(__dirname, '..', '..', 'app', r, 'page.tsx'))).toBe(true);
    }
  });

  it('no forbidden wording', () => {
    for (const src of [b27, si, lib]) {
      expect(src).not.toMatch(/accountant|\bACCA\b|accurate|guaranteed/i);
    }
  });
});
