import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CgtDeadlinesArticle from '../../components/CgtDeadlinesArticle';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';
import { janNovPaymentPassed } from '../../lib/cgtDeadlinePhase';

const deadlines = (day: string) =>
  renderToStaticMarkup(React.createElement(CgtDeadlinesArticle, { serverDay: day }));
// The calculator starts on a 20 November 2026 disposal, so its rendered result line is the Jan-Nov case.
const calc = (day: string) =>
  renderToStaticMarkup(React.createElement(CapitalGainsTaxClient, { serverDay: day }));

const PAY_BY_DEC = 'Pay by <strong>15 December 2026</strong>.';
const PASSED =
  'The payment date, <strong>15 December 2026</strong>, has passed. Pay as soon as possible. Revenue says: “A late payment will incur an interest charge”.';

describe('janNovPaymentPassed(disposal, today)', () => {
  it.each([
    ['2026-11-20', '2026-12-10', false],
    ['2026-11-20', '2026-12-15', false],
    ['2026-11-20', '2026-12-16', true],
    ['2026-01-01', '2026-12-16', true],
    ['2026-11-30', '2027-01-15', true],
    ['2026-11-20', '2027-02-01', true],
    ['2026-12-01', '2026-12-16', false],
    ['2026-12-10', '2026-12-16', false],
    ['2026-12-31', '2027-01-15', false],
    ['2025-06-01', '2025-12-16', true],
    ['2025-06-01', '2025-12-15', false],
    ['not-a-date', '2026-12-16', false]
  ])('disposal %s on %s -> %s', (disposal, today, expected) => {
    expect(janNovPaymentPassed(disposal, today)).toBe(expected);
  });
});

describe('calculator result line for the default 20 November 2026 disposal', () => {
  it.each(['2026-12-10', '2026-12-15'])('%s: still says Pay by 15 December 2026', (day) => {
    const html = calc(day);
    expect(html).toContain(PAY_BY_DEC);
    expect(html).not.toContain('Pay as soon as possible');
  });

  it.each(['2026-12-16', '2027-01-15'])('%s: says the 15 December payment date has passed', (day) => {
    const html = calc(day);
    expect(html).toContain(PASSED);
    expect(html).not.toContain(PAY_BY_DEC);
    expect(html).toContain('File your CGT return by <strong>31 October 2027</strong>');
  });
});

describe('worked example on /cgt-payment-deadlines-ireland', () => {
  it.each(['2026-12-10'])('%s: payment date is 15 December 2026', (day) => {
    expect(deadlines(day)).toContain(
      'so the payment date is <strong>15 December 2026</strong>.'
    );
  });

  it('2026-12-15: payment date is today, 15 December 2026', () => {
    expect(deadlines('2026-12-15')).toContain(
      'so the payment date is <strong>today, 15 December 2026</strong>.'
    );
  });

  it.each(['2026-12-16', '2027-01-15', '2027-02-01', '2027-06-01'])(
    '%s: past tense, 15 December 2026 has passed',
    (day) => {
      const html = deadlines(day);
      expect(html).toContain(
        'so the payment date was <strong>15 December 2026</strong>, which has passed.'
      );
      expect(html).not.toContain('so the payment date is <strong>15 December 2026</strong>.');
    }
  );
});
