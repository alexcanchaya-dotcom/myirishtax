import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';
import CgtDecemberDisposalsArticle from '../../components/CgtDecemberDisposalsArticle';
import CgtDeadlinesArticle from '../../components/CgtDeadlinesArticle';
import { calculateCgt } from '../../lib/capitalGainsTax';
import {
  DEFAULT_DISPOSAL_DATE,
  DECEMBER_2026_FALLBACK_DATE,
  defaultDecember2026Date,
  formatCgtPaymentSummary,
  isDecember2026Date,
  resolveInitialDisposalDate,
  type SupportedCgtResult,
} from '../../lib/cgtUrlState';

describe('cgtUrlState helpers', () => {
  it('detects December 2026 dates accurately', () => {
    expect(isDecember2026Date('2026-12-01')).toBe(true);
    expect(isDecember2026Date('2026-12-18')).toBe(true);
    expect(isDecember2026Date('2026-12-31')).toBe(true);
    expect(isDecember2026Date('2026-11-30')).toBe(false);
    expect(isDecember2026Date('2027-01-01')).toBe(false);
    expect(isDecember2026Date('2026-12-32')).toBe(false);
    expect(isDecember2026Date('not-a-date')).toBe(false);
  });

  it('anchors defaultDecember2026Date to today inside December 2026 and falls back outside it', () => {
    expect(defaultDecember2026Date('2026-12-18')).toBe('2026-12-18');
    expect(defaultDecember2026Date('2026-12-01')).toBe('2026-12-01');
    expect(defaultDecember2026Date('2026-12-31')).toBe('2026-12-31');
    expect(defaultDecember2026Date('2027-01-10')).toBe(DECEMBER_2026_FALLBACK_DATE);
    expect(defaultDecember2026Date('2026-11-25')).toBe(DECEMBER_2026_FALLBACK_DATE);
  });

  it('resolves ?period=december-2026, ?disposal=december, and explicit ?date=YYYY-MM-DD', () => {
    expect(resolveInitialDisposalDate('?period=december-2026', '2026-12-18')).toEqual({
      disposalDate: '2026-12-18',
      presetApplied: true,
    });
    expect(resolveInitialDisposalDate('?disposal=december', '2027-01-12')).toEqual({
      disposalDate: '2026-12-15',
      presetApplied: true,
    });
    expect(resolveInitialDisposalDate('?date=2026-12-22', '2026-12-18')).toEqual({
      disposalDate: '2026-12-22',
      presetApplied: true,
    });
  });

  it('keeps the default disposal date for missing, invalid, or pre-2012 query params', () => {
    for (const q of ['', '?period=unknown', '?date=2010-01-01', '?date=2026-02-30', '?date=bad']) {
      expect(resolveInitialDisposalDate(q, '2026-12-18')).toEqual({
        disposalDate: DEFAULT_DISPOSAL_DATE,
        presetApplied: false,
      });
    }
  });
});

describe('formatCgtPaymentSummary', () => {
  it('formats a December 2026 disposal with 31% provisional rate, Sunday 31 Jan note, and CG1 deadline', () => {
    const result = calculateCgt({
      disposalDate: '2026-12-18',
      proceeds: 25_000,
      acquisitionCost: 15_000,
      enhancementExpenditure: 0,
      acquisitionCosts: 0,
      disposalCosts: 0,
      otherGains: 0,
      otherLosses: 0,
      lossesBroughtForward: 0,
    }) as SupportedCgtResult;

    const summary = formatCgtPaymentSummary({
      disposalDate: '2026-12-18',
      today: '2026-12-18',
      result,
    });

    expect(summary).toContain('Tax year: 2026');
    expect(summary).toContain('Disposal date: 18 December 2026');
    expect(summary).toContain('Later period (1 December to 31 December 2026)');
    expect(summary).toContain('Less personal exemption: €1,270.00');
    expect(summary).toContain('Taxable gain: €8,730.00');
    expect(summary).toContain('CGT rate: 31%');
    expect(summary).not.toContain('(provisional)');
    expect(summary).not.toContain('not enacted');
    expect(summary).toContain('Estimated CGT due: €2,706.30');
    expect(summary).not.toContain('€2,880.90'); // 33% 'if not enacted' note dropped: 31% is law
    expect(summary).toContain('31 January 2027 (Sunday — aim to pay by Friday 29 January 2027 via ROS or myAccount)');
    expect(summary).toContain('CGT return (CG1 / Form 11) deadline: 31 October 2027');
    expect(summary).not.toContain('15 December 2026');
    expect(summary).not.toMatch(/Aleksander|Canchaya|McAllen|ACCA|accountant|085|760 4985/i);
  });

  it('flags passed 15 December deadline for a Jan-Nov 2026 disposal checked on 18 Dec 2026', () => {
    const result = calculateCgt({
      disposalDate: '2026-11-20',
      proceeds: 20_000,
      acquisitionCost: 10_000,
      enhancementExpenditure: 0,
      acquisitionCosts: 0,
      disposalCosts: 0,
      otherGains: 0,
      otherLosses: 1_000,
      lossesBroughtForward: 500,
    }) as SupportedCgtResult;

    const summary = formatCgtPaymentSummary({
      disposalDate: '2026-11-20',
      today: '2026-12-18',
      result,
    });

    expect(summary).toContain('Initial period (1 January to 30 November 2026)');
    expect(summary).toContain('Less allowable losses this year: €1,000.00');
    expect(summary).toContain('Less losses brought forward: €500.00');
    expect(summary).toContain('15 December 2026 (passed — pay as soon as possible via ROS or myAccount');
  });

  it('shows 33% non-provisional rate for pre-7-Oct-2026 disposals and reports carried-forward losses', () => {
    const result = calculateCgt({
      disposalDate: '2026-09-15',
      proceeds: 10_000,
      acquisitionCost: 14_000,
      enhancementExpenditure: 0,
      acquisitionCosts: 0,
      disposalCosts: 0,
      otherGains: 0,
      otherLosses: 0,
      lossesBroughtForward: 2_000,
    }) as SupportedCgtResult;

    const summary = formatCgtPaymentSummary({
      disposalDate: '2026-09-15',
      today: '2026-10-01',
      result,
    });

    expect(summary).toContain('CGT rate: 33%');
    expect(summary).not.toContain('provisional');
    expect(summary).toContain('Losses to carry forward: €6,000.00');
    expect(summary).toContain('Payment deadline: 15 December 2026 (pay via ROS or myAccount)');
  });
});

describe('CapitalGainsTaxClient December quick-fill & payment summary UI', () => {
  it('pre-fills December 2026 when ?period=december-2026 is passed and shows 31 Jan 2027 deadline', () => {
    const html = renderToStaticMarkup(
      React.createElement(CapitalGainsTaxClient, {
        serverDay: '2026-12-18',
        initialSearch: '?period=december-2026',
      }),
    );

    expect(html).toContain('value="2026-12-18"');
    expect(html).toContain('Pay by <strong>31 January 2027</strong>.');
    expect(html).toContain('Friday 29 January 2027');
    expect(html).toContain('December 2026 disposal window selected');
    expect(html).toContain('Copy payment summary');
    expect(html).toContain('Print summary');
    expect(html).not.toContain('Pay as soon as possible');
    expect(html).not.toMatch(/Aleksander|Canchaya|McAllen|ACCA|accountant|760 4985/i);
  });

  it('offers the 1-click December 2026 quick-fill button when opened on the default November date', () => {
    const html = renderToStaticMarkup(
      React.createElement(CapitalGainsTaxClient, {
        serverDay: '2026-12-18',
      }),
    );

    expect(html).toContain('Sold in December 2026? Set date (due 31 Jan 2027)');
    expect(html).toContain('Copy payment summary');
    expect(html).toContain('Print summary');
  });
});

describe('December 2026 funnel internal links', () => {
  it('links from /cgt-december-disposals-31-january to the December-preset calculator', () => {
    const html = renderToStaticMarkup(
      React.createElement(CgtDecemberDisposalsArticle, { serverDay: '2026-12-18' }),
    );
    expect(html).toContain('href="/capital-gains-tax-calculator?period=december-2026"');
  });

  it('links from /cgt-payment-deadlines-ireland to both the December guide and December-preset calculator', () => {
    const html = renderToStaticMarkup(
      React.createElement(CgtDeadlinesArticle, { serverDay: '2026-12-18' }),
    );
    expect(html).toContain('href="/cgt-december-disposals-31-january"');
    expect(html).toContain('href="/capital-gains-tax-calculator?period=december-2026"');
  });
});
