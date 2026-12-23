import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';
import CgtDecemberDisposalsPage, {
  metadata as articleMeta
} from '../../app/cgt-december-disposals-31-january/page';
import { generateMetadata as calculatorMetadata } from '../../app/capital-gains-tax-calculator/page';
import sitemap, { SITEMAP_PATHS } from '../../app/sitemap';
import {
  calculatorMeta,
  cgtSchedule,
  irishToday,
  weekendNote
} from '../../lib/cgtDeadlinePhase';
import { cgtCalculatorFaq } from '../../lib/cgtCalculatorFaq';

const read = (p: string) =>
  fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const page = (day: string) =>
  renderToStaticMarkup(
    React.createElement(CapitalGainsTaxClient, { serverDay: day })
  );
const jsonLd = (html: string) => {
  const m = html.match(
    /<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"FAQPage".*?\})<\/script>/
  );
  return m ? JSON.parse(m[1].replace(/\\u003c/g, '<')) : null;
};

describe('cgtSchedule phases (Irish calendar day)', () => {
  it.each([
    ['2026-12-14', 'before-dec-15'],
    ['2026-12-15', 'before-dec-15'],
    ['2026-12-16', 'after-dec-15'],
    ['2026-12-31', 'after-dec-15'],
    ['2027-01-01', 'january'],
    ['2027-01-31', 'january'],
    ['2027-02-01', 'before-dec-15']
  ])('%s is %s', (day, phase) => {
    expect(cgtSchedule(day)!.phase).toBe(phase);
  });

  it('works out the right year and due dates around the new year', () => {
    const dec = cgtSchedule('2026-12-16')!;
    expect(dec.decemberYear).toBe(2026);
    expect(dec.decemberDue).toBe('2027-01-31');
    expect(dec.janNovDue).toBe('2026-12-15');
    const jan = cgtSchedule('2027-01-10')!;
    expect(jan.decemberYear).toBe(2026);
    expect(jan.decemberDue).toBe('2027-01-31');
    expect(jan.janNovDue).toBeNull();
    const feb = cgtSchedule('2027-02-01')!;
    expect(feb.decemberYear).toBe(2027);
    expect(feb.decemberDue).toBe('2028-01-31');
    expect(feb.janNovDue).toBe('2027-12-15');
  });

  it('31 January 2027 is a Sunday: Friday 29 January is suggested, with no claim about a Revenue rule', () => {
    const s = cgtSchedule('2026-12-16')!;
    expect(s.decemberDueWeekday).toBe('Sunday');
    expect(s.decemberDueOnWeekend).toBe(true);
    expect(s.fridayBefore).toBe('2027-01-29');
    const note = weekendNote(s)!;
    expect(note).toContain('31 January 2027 is a Sunday');
    expect(note).toContain('Friday 29 January 2027');
    expect(note).toContain('does not say it moves');
    expect(note).toContain('(our suggestion, not a Revenue rule)');
    // 31 January 2028 is a Monday: no note.
    expect(weekendNote(cgtSchedule('2027-12-16')!)).toBeNull();
  });

  it('rejects impossible days and irishToday gives a YYYY-MM-DD day', () => {
    expect(cgtSchedule('2026-02-30')).toBeNull();
    expect(cgtSchedule('not a date')).toBeNull();
    expect(irishToday(new Date('2026-12-16T00:30:00Z'))).toBe('2026-12-16');
  });
});

describe('calculator page by day', () => {
  it('14 Dec: both dates, 15 December first', () => {
    const html = page('2026-12-14');
    expect(html).toContain('When is CGT due for 2026 sales?');
    expect(
      html.indexOf('pay by <strong>15 December 2026</strong>')
    ).toBeGreaterThan(-1);
  });

  it('16 Dec: leads with 31 January 2027, says 15 December has passed, mentions the Sunday', () => {
    const html = page('2026-12-16');
    expect(html).toContain('December 2026 sales: by 31 January 2027');
    expect(html).toContain(
      'the payment date, <strong>15 December 2026</strong>, has passed'
    );
    expect(html).toContain('31 January 2027 is a Sunday');
    expect(html).toContain('href="/cgt-december-disposals-31-january"');
    expect(
      html.indexOf('pay by <strong>31 January 2027</strong>')
    ).toBeLessThan(
      html.indexOf(
        'the payment date, <strong>15 December 2026</strong>, has passed'
      )
    );
  });

  it('the visible FAQ and the FAQPage JSON-LD say the same thing on both sides of 16 Dec', () => {
    for (const day of ['2026-12-14', '2026-12-16', '2027-01-15']) {
      const html = page(day);
      const ld = jsonLd(html);
      expect(ld).not.toBeNull();
      expect(ld.mainEntity).toHaveLength(7);
      const faq = cgtCalculatorFaq(cgtSchedule(day)!);
      expect(ld.mainEntity.map((q: any) => q.acceptedAnswer.text)).toEqual(
        faq.map((f) => f.a)
      );
    }
    expect(
      jsonLd(page('2026-12-16')).mainEntity[0].acceptedAnswer.text
    ).toContain('For disposals in December 2026, pay by 31 January 2027');
  });

  it('keeps the provisional-31% caveat, the not-tax-advice line and the Bill status line on every day', () => {
    for (const day of ['2026-12-14', '2026-12-16', '2027-01-15']) {
      const html = page(day);
      expect(html).not.toContain('The 31% rate is provisional');
      expect(html).not.toContain('around 7 February');
      expect(html).toContain('Finance (No. 2) Act 2026');
      expect(html).toMatch(/general information, not tax advice/i);
    }
  });

  it('exemption: says it cannot be transferred (Revenue, what is exempt from CGT)', () => {
    expect(page('2026-12-16')).toContain(
      'You cannot transfer your exemption to your spouse or civil partner'
    );
  });

  it('title <= 60 and description <= 155 characters in every phase; December variant names 31 January', () => {
    for (const day of [
      '2026-12-14',
      '2026-12-16',
      '2027-01-15',
      '2027-02-02'
    ]) {
      const m = calculatorMeta(cgtSchedule(day)!);
      expect(m.title.length).toBeLessThanOrEqual(60);
      expect(m.description.length).toBeLessThanOrEqual(155);
    }
    expect(calculatorMeta(cgtSchedule('2026-12-16')!).title).toContain(
      '31 Jan 2027'
    );
    expect(calculatorMeta(cgtSchedule('2026-12-14')!).title).toContain(
      '15 Dec/31 Jan'
    );
    const live = calculatorMetadata() as any;
    expect(live.alternates.canonical).toBe('/capital-gains-tax-calculator');
  });
});

describe('new article /cgt-december-disposals-31-january', () => {
  const html = renderToStaticMarkup(
    React.createElement(CgtDecemberDisposalsPage)
  );
  const src = read('app/cgt-december-disposals-31-january/page.tsx');

  it('title <= 60, description <= 155, canonical path', () => {
    expect(String(articleMeta.title).length).toBeLessThanOrEqual(60);
    expect(String(articleMeta.description).length).toBeLessThanOrEqual(155);
    expect(articleMeta.alternates?.canonical).toBe(
      '/cgt-december-disposals-31-january'
    );
  });

  it('has FAQPage JSON-LD that matches the visible questions', () => {
    const ld = jsonLd(html);
    expect(ld.mainEntity.length).toBeGreaterThanOrEqual(5);
    for (const q of ld.mainEntity) expect(html).toContain(q.name);
  });

  it('states the Sunday honestly, the 31% caveat, the exemption fact and the not-tax-advice line', () => {
    expect(html).toContain('31 January 2027');
    expect(html).toContain('Sunday');
    expect(html).toContain('Friday 29 January 2027');
    expect(html).toContain(
      'does not say what happens when that date is a weekend'
    );
    expect(html).toContain('This is our suggestion, not a Revenue rule');
    expect(html).toContain('The 31% rate is now law');
    expect(html).not.toContain('around 7 February 2027');
    expect(html).toContain(
      'cannot transfer the exemption to your spouse or civil partner'
    );
    expect(html).toMatch(/general information, not tax advice/);
  });

  it('links to the calculator, the deadlines article and Revenue; is in the sitemap and related links', () => {
    expect(html).toContain('href="/capital-gains-tax-calculator"');
    expect(html).toContain('href="/cgt-payment-deadlines-ireland"');
    expect(html).toContain(
      'revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx'
    );
    expect(SITEMAP_PATHS).toContain('/cgt-december-disposals-31-january');
    expect(sitemap().map((e) => e.url)).toContain(
      'https://myirishtax.com/cgt-december-disposals-31-january'
    );
  });

  it('no personal name, no accountant or ACCA claim, no invented numbers about traffic or users', () => {
    for (const s of [
      html,
      src,
      page('2026-12-16'),
      read('lib/cgtDeadlinePhase.ts'),
      read('lib/cgtCalculatorFaq.ts'),
      read('components/CgtDatesBox.tsx')
    ]) {
      expect(s).not.toMatch(
        /Aleksander|Canchaya|McAllen|ACCA|accountant|reviewed by|checked by|thousands of|\d+ users/i
      );
    }
  });
});
