import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CgtDatesBox } from '../../components/cgt/CgtDatesBox';
import { CgtDeadlineStatus } from '../../components/cgt/CgtDeadlineStatus';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('calculator dates box (#126) after the main merge', () => {
  it('12 and 15 Dec 2026: unchanged, both payment dates', () => {
    for (const day of ['2026-12-12T12:00:00Z', '2026-12-15T12:00:00Z']) {
      const t = text(renderToStaticMarkup(<CgtDatesBox now={day} />));
      expect(t).toContain('When is CGT due for 2026 sales?');
      expect(t).toContain('pay by 15 December 2026');
      expect(t).toContain('pay by 31 January 2027');
      expect(t).not.toContain('has passed');
    }
  });

  it('16 Dec 2026: 31 January 2027 for December disposals, and 15 December is shown as passed', () => {
    const html = renderToStaticMarkup(<CgtDatesBox now="2026-12-16T12:00:00Z" />);
    const t = text(html);
    expect(html).toContain('data-phase="after-dec-15"');
    expect(t).toContain('Sold, gifted or transferred in December 2026: pay by 31 January 2027');
    expect(t).toContain('The payment date for disposals from 1 January to 30 November 2026 was 15 December 2026, which has passed.');
    expect(t).not.toMatch(/pay by 15 December/);
    expect(t).not.toMatch(/days? (left|to go)|hurry|last chance|urgent/i);
  });

  it('31 Dec 2026, 10 Jan 2027 and 31 Jan 2027: still 31 January 2027 first', () => {
    for (const day of ['2026-12-31T12:00:00Z', '2027-01-10T12:00:00Z', '2027-01-31T12:00:00Z']) {
      const t = text(renderToStaticMarkup(<CgtDatesBox now={day} />));
      expect(t).toContain('pay by 31 January 2027');
      expect(t).toContain('which has passed');
      expect(t).not.toMatch(/pay by 15 December/);
    }
  });

  it('switches at midnight Irish time (Dublin is on UTC in December)', () => {
    expect(text(renderToStaticMarkup(<CgtDatesBox now="2026-12-15T23:59:59Z" />))).toContain('pay by 15 December 2026');
    const t = text(renderToStaticMarkup(<CgtDatesBox now="2026-12-16T00:00:00Z" />));
    expect(t).toContain('which has passed');
  });

  it('without a fixed date the server render shows the built list and does not crash', () => {
    const t = text(renderToStaticMarkup(<CgtDatesBox />));
    expect(t).toContain('pay by 31 January 2027');
  });

  it('the calculator page renders the dates box', () => {
    expect(renderToStaticMarkup(<CapitalGainsTaxClient />)).toContain('data-testid="cgt-dates-box"');
  });
});

describe('deadlines article status line', () => {
  it('16 Dec 2026: says 15 December has passed and gives 31 January 2027', () => {
    const t = text(renderToStaticMarkup(<CgtDeadlineStatus now="2026-12-16T12:00:00Z" />));
    expect(t).toContain('The 15 December 2026 payment date has passed.');
    expect(t).toContain('CGT on disposals in December 2026 is due by 31 January 2027.');
  });

  it('10 Jan 2027: December 2026 disposals due 31 January 2027', () => {
    const t = text(renderToStaticMarkup(<CgtDeadlineStatus now="2027-01-10T12:00:00Z" />));
    expect(t).toContain('CGT on disposals in December 2026 is due by 31 January 2027.');
  });

  it('renders nothing on 15 Dec 2026, on 1 Feb 2027, or on the server without a date', () => {
    expect(renderToStaticMarkup(<CgtDeadlineStatus now="2026-12-15T12:00:00Z" />)).toBe('');
    expect(renderToStaticMarkup(<CgtDeadlineStatus now="2027-02-01T12:00:00Z" />)).toBe('');
    expect(renderToStaticMarkup(<CgtDeadlineStatus />)).toBe('');
  });
});
