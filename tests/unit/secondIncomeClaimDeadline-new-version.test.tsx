import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SecondIncomeForm12Page from '../../app/second-income-form-12/page';
import { SECOND_INCOME_FAQ } from '../../lib/budgetSecondIncomeFaq';

const plain = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

const PATTERN =
  'The deadline for a 2022 claim is 31 December 2026; from 1 January 2027, 2022 can no longer be claimed.';

describe('2022 claim deadline wording on /second-income-form-12 (new version)', () => {
  const html = renderToStaticMarkup(<SecondIncomeForm12Page />);
  const visible = plain(html);

  it('states the 2022 deadline in wording true on 31 December 2026 and from 1 January 2027', () => {
    expect(visible).toContain(PATTERN);
    expect(visible).not.toContain('So 2022 returns must be in by 31 December 2026');
  });

  it('uses the same wording in the FAQ and keeps one FAQPage', () => {
    const faq = SECOND_INCOME_FAQ.find((f) => f.q.startsWith('What are the deadlines'));
    expect(faq?.a).toContain(PATTERN);
    expect(faq?.a).not.toContain('so 2022 returns must be in');
    expect(html.match(/"@type":"FAQPage"/g)).toHaveLength(1);
  });

  it('does not change the other deadline figures', () => {
    for (const s of ['by 31 October 2026', '18 November 2026', 'Preliminary tax for 2026']) {
      expect(visible).toContain(s);
    }
  });
});
