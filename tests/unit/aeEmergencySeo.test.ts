import fs from 'fs';
import path from 'path';
import { AUTO_ENROLMENT_FAQ, EMERGENCY_TAX_FAQ } from '@/lib/aeEmergencyFaq';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('auto-enrolment + emergency tax SEO patch', () => {
  const ae = read('app/auto-enrolment-calculator/AutoEnrolmentCalculatorClient.tsx');
  const et = read('app/emergency-tax-ireland/page.tsx');

  it('auto-enrolment renders FAQ (FAQPage JSON-LD) and WebApplication JSON-LD', () => {
    expect(ae).toContain('<Faq items={AUTO_ENROLMENT_FAQ} />');
    expect(ae).toContain('<WebAppJsonLd');
    expect(ae).toContain('path="/auto-enrolment-calculator"');
  });

  it('FAQ data lives in lib, not exported from route files', () => {
    expect(ae).not.toMatch(/export const AUTO_ENROLMENT_FAQ/);
    expect(et).not.toMatch(/export const EMERGENCY_TAX_FAQ/);
    expect(AUTO_ENROLMENT_FAQ).toHaveLength(4);
    expect(EMERGENCY_TAX_FAQ).toHaveLength(4);
  });

  it('auto-enrolment FAQ only repeats figures from main', () => {
    const txt = AUTO_ENROLMENT_FAQ.map((f) => f.a).join(' ');
    for (const s of ['23 to 60', '€20,000', 'months 7 and 8', 'after 2 years', '1.5%', '0.5%', '€80,000', 'do not get income tax relief']) {
      expect(txt).toContain(s);
    }
  });

  it('emergency tax FAQ figures match the page', () => {
    const txt = EMERGENCY_TAX_FAQ.map((f) => f.a).join(' ');
    for (const s of ['40%', '20%', 'week 5', '8%', 'RPN']) expect(txt).toContain(s);
  });

  it('auto-enrolment links to take-home and contractor calculators', () => {
    expect(ae).toContain('href="/"');
    expect(ae).toContain('href="/contractor-calculator"');
  });

  it('emergency tax renders FAQ and new internal links', () => {
    expect(et).toContain('<Faq items={EMERGENCY_TAX_FAQ} />');
    expect(et).toContain('href="/paye-refund-check"');
    expect(et).toContain('href="/tax-back-leaving-ireland"');
  });

  it('linked routes exist', () => {
    for (const r of ['paye-refund-check', 'tax-back-leaving-ireland', 'contractor-calculator']) {
      expect(fs.existsSync(path.join(__dirname, '..', '..', 'app', r, 'page.tsx'))).toBe(true);
    }
  });

  it('no forbidden wording', () => {
    for (const src of [ae, et, read('lib/aeEmergencyFaq.ts')]) expect(src).not.toMatch(/accountant|\bACCA\b|accurate|guaranteed/i);
  });
});
