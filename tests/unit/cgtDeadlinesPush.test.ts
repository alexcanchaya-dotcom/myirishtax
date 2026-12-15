import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';
import { CGT_BILL_STATUS } from '../../lib/capitalGainsTax';
import { cgtCalculatorFaq } from '../../lib/cgtCalculatorFaq';
import { cgtSchedule } from '../../lib/cgtDeadlinePhase';

const read = (p: string) =>
  fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

describe('CGT deadline push (calculator page dates box + FAQ, deadlines article)', () => {
  const client = read(
    'app/capital-gains-tax-calculator/CapitalGainsTaxClient.tsx'
  );
  const article =
    read('app/cgt-payment-deadlines-ireland/page.tsx') +
    read('lib/cgtDeadlinesArticle.ts') +
    read('components/CgtDeadlinesArticle.tsx');

  it('calculator page (before 16 Dec) shows both 2026 payment dates and a 7-question FAQ', () => {
    const html = renderToStaticMarkup(
      React.createElement(CapitalGainsTaxClient, { serverDay: '2026-12-14' })
    );
    expect(html).toContain('15 December 2026');
    expect(html).toContain('31 January 2027');
    expect(html).toContain('href="/cgt-payment-deadlines-ireland"');
    expect(client).toContain('<Faq items={faqItems} />');
    expect(cgtCalculatorFaq(cgtSchedule('2026-12-14')!)).toHaveLength(7);
    expect(html).toContain('FAQPage');
  });

  it('both pages keep the provisional 31% caveat and the Bill status line from the shared constant', () => {
    expect(client).toContain('The 31% rate is provisional');
    expect(client).toContain('CGT_BILL_STATUS.checkedOn');
    expect(article).toContain('**Provisional:**');
    expect(article).toContain('${CGT_BILL_STATUS.checkedOn}');
    expect(CGT_BILL_STATUS.enacted).toBe(false);
  });

  it('article carries the not-tax-advice line, is in the sitemap and related links', () => {
    expect(article).toContain('general information, not tax advice');
    expect(article).toContain('<TaxDisclaimer />');
    expect(article).toContain("path: '/cgt-payment-deadlines-ireland'");
    expect(read('app/sitemap.ts')).toContain(
      "'/cgt-payment-deadlines-ireland'"
    );
    expect(read('components/RelatedCalculators.tsx')).toContain(
      "href: '/cgt-payment-deadlines-ireland'"
    );
  });

  it('no personal name, accountant or ACCA claim; footer no longer shows Rental (coming soon)', () => {
    for (const s of [client, article, read('app/layout.tsx')]) {
      expect(s).not.toMatch(
        /Aleksander|Canchaya|McAllen|ACCA|accountant|reviewed by|checked by/i
      );
    }
    expect(read('app/layout.tsx')).not.toContain('Rental (coming soon)');
  });
});
