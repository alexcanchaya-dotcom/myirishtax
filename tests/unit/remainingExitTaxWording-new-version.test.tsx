import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import EffectiveTaxRateIrelandPage from '../../app/effective-tax-rate-ireland/page';
import CapitalGainsTaxPage from '../../app/capital-gains-tax-calculator/page';
import CgtPaymentDeadlinesPage from '../../app/cgt-payment-deadlines-ireland/page';
import SecondIncomeForm12Page from '../../app/second-income-form-12/page';

const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

describe.each([
  ['31 December 2026', '2026-12-31T23:59:59Z'],
  ['1 January 2027', '2027-01-01T00:00:00Z'],
])('remaining exit tax and source wording on %s (new version)', (_label, time) => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    jest.setSystemTime(new Date(time));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('names both exit tax rates on the effective tax rate guide', () => {
    const text = plain(renderToStaticMarkup(<EffectiveTaxRateIrelandPage />));
    expect(text).toContain('how exit tax (38% in 2026, 35% from 1 January 2027) and 8-year deemed disposal work on funds.');
    expect(text).not.toContain('the 38% exit tax rate');
  });

  it('names both exit tax rates in the CGT calculator FAQ and its structured data', () => {
    const html = renderToStaticMarkup(<CapitalGainsTaxPage />);
    const expected = 'exit tax instead: 38% in 2026, 35% from 1 January 2027, with a deemed disposal every 8 years';
    expect(plain(html)).toContain(expected);
    const ld = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g), (m) => m[1]).join(' ');
    expect(ld).toContain(expected);
    expect(html).not.toContain('38% from 1 January 2026');
  });

  it('names both exit tax rates on the CGT payment deadlines guide', () => {
    const text = plain(renderToStaticMarkup(<CgtPaymentDeadlinesPage />));
    expect(text).toMatch(/That rate is 38% in 2026 \( ?Revenue eBrief 016\/26 ?\) and 35% from 1 January 2027\./);
    expect(text).not.toContain('38% from 1 January 2026');
  });

  it('describes the 2025 filing dates in past tense in the second-income sources', () => {
    const text = plain(renderToStaticMarkup(<SecondIncomeForm12Page />));
    expect(text).toContain('chargeable person tests at €5,000 net / €30,000 gross; was due 31 October 2026;');
    expect(text).toContain('Form 11 2025 was due 31 Oct 2026; ROS deadline was 18 Nov 2026');
    expect(text).not.toContain('gross; due 31 October 2026');
    expect(text).not.toContain('Form 11 2025 due 31 Oct 2026');
  });
});
