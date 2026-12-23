import React from 'react';
import { SessionProvider } from 'next-auth/react';
import { renderToStaticMarkup } from 'react-dom/server';
import CgtDecemberDisposalsArticle from '../../components/CgtDecemberDisposalsArticle';
import CgtDeadlinesArticle from '../../components/CgtDeadlinesArticle';
import HomePage from '../../app/HomeClient';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';
import {
  cgtSchedule,
  homeCgtLinkText,
  janNovDateStatus
} from '../../lib/cgtDeadlinePhase';

const render = (el: React.ReactElement) => renderToStaticMarkup(el);
const dec = (day: string) =>
  render(React.createElement(CgtDecemberDisposalsArticle, { serverDay: day }));
const deadlines = (day: string) =>
  render(React.createElement(CgtDeadlinesArticle, { serverDay: day }));
const home = (day: string) =>
  render(
    React.createElement(
      SessionProvider,
      { session: null } as any,
      React.createElement(HomePage as any, { serverDay: day })
    )
  );
const calc = (day: string) =>
  render(React.createElement(CapitalGainsTaxClient, { serverDay: day }));

const jsonLdFaq = (html: string) => {
  const m = html.match(
    /<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"FAQPage".*?\})<\/script>/
  );
  return m ? JSON.parse(m[1].replace(/\\u003c/g, '<')) : null;
};
const visibleAnswers = (html: string) =>
  [
    ...html.matchAll(
      /<details[^>]*>[\s\S]*?<\/summary><p[^>]*>([\s\S]*?)<\/p>/g
    )
  ].map((m) =>
    m[1]
      .replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&amp;/g, '&')
  );

describe('15 December wording by day', () => {
  it.each([
    ['2026-12-10', 'upcoming'],
    ['2026-12-14', 'upcoming'],
    ['2026-12-15', 'today'],
    ['2026-12-16', 'passed'],
    ['2027-01-15', 'passed']
  ])('%s is %s', (day, status) => {
    expect(janNovDateStatus(cgtSchedule(day)!)).toBe(status);
  });
});

describe('/cgt-december-disposals-31-january by day', () => {
  it('15 Dec: 15 December is today, not passed; no "missed" heading', () => {
    const html = dec('2026-12-15');
    expect(html).toContain('15 December 2026 (today)');
    expect(html).not.toContain('(passed)');
    expect(html).not.toContain('If you missed 15 December');
    expect(html).toContain('If you sold between 1 January and 30 November');
    expect(html).toContain('the payment date is today, 15 December 2026');
  });

  it('before 15 Dec: 15 December is upcoming', () => {
    const html = dec('2026-12-10');
    expect(html).toContain('15 December 2026 (upcoming)');
    expect(html).not.toContain('(passed)');
    expect(html).not.toContain('If you missed 15 December');
  });

  it.each(['2026-12-16', '2027-01-15'])('%s: 15 December has passed', (day) => {
    const html = dec(day);
    expect(html).toContain('15 December 2026 (passed)');
    expect(html).toContain('If you missed 15 December');
    expect(html).toContain('15 December 2026, has passed');
    expect(html).not.toContain('(today)');
  });

  it('states Revenue\'s late-payment rule with a link, and no "pay as soon as you can"', () => {
    for (const day of ['2026-12-15', '2026-12-16']) {
      const html = dec(day);
      expect(html).toContain('A late payment will incur an interest charge');
      expect(html).toContain(
        'href="https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx"'
      );
      expect(html).not.toContain('pay as soon as you can');
    }
  });

  it('keeps the copy rules on both sides of 16 Dec', () => {
    for (const day of ['2026-12-15', '2026-12-16']) {
      const html = dec(day);
      expect(html).toContain('The 31% rate is now law');
      expect(html).not.toContain('around 7 February 2027');
      expect(html).toContain('general information, not tax advice');
      expect(html).toContain('FAQPage');
      expect(html).not.toMatch(/Aleksander|Canchaya|McAllen|ACCA|accountant/i);
    }
  });
});

describe('/cgt-payment-deadlines-ireland by day', () => {
  it('15 Dec: leads with 15 December and 31 January', () => {
    const html = deadlines('2026-12-15');
    expect(html).toContain('15 December and 31 January explained');
    expect(html).not.toContain('Next payment date: 31 January 2027');
    expect(html).not.toContain('(passed)');
    expect(html.indexOf('1 January to 30 November')).toBeLessThan(
      html.indexOf('1 December to 31 December')
    );
  });

  it.each(['2026-12-16', '2027-01-15'])(
    '%s: leads with 31 January 2027',
    (day) => {
      const html = deadlines(day);
      expect(html).toContain('31 January 2027 for December sales');
      expect(html).toContain('Next payment date: 31 January 2027');
      expect(html).toContain('Tuesday 15 December 2026 (passed)');
      const table = html.slice(
        html.indexOf('<table'),
        html.indexOf('</table>')
      );
      expect(table.indexOf('1 December to 31 December')).toBeLessThan(
        table.indexOf('1 January to 30 November')
      );
    }
  );

  it('keeps the copy rules on both sides of 16 Dec', () => {
    for (const day of ['2026-12-15', '2026-12-16']) {
      const html = deadlines(day);
      expect(html).toContain('Now law:');
      expect(html).toContain('general information, not tax advice');
      expect(html).not.toMatch(/Aleksander|Canchaya|McAllen|ACCA|accountant/i);
    }
  });
});

describe('home page CGT link text by day', () => {
  it('15 Dec: due 15 December or 31 January', () => {
    expect(home('2026-12-15')).toContain(
      'capital gains tax (due 15 December or 31 January)'
    );
  });

  it.each(['2026-12-16', '2027-01-15'])(
    '%s: December sales due 31 January 2027',
    (day) => {
      const html = home(day);
      expect(html).toContain(
        'capital gains tax (December sales due 31 January 2027)'
      );
      expect(html).not.toContain(
        'capital gains tax (due 15 December or 31 January)'
      );
    }
  );

  it('1 Feb 2027: back to both dates, for the new year', () => {
    expect(homeCgtLinkText(cgtSchedule('2027-02-01')!)).toBe(
      'capital gains tax (due 15 December or 31 January)'
    );
  });
});

describe('calculator page: "has passed" wording and FAQ JSON-LD equals the visible FAQ', () => {
  it('from 16 Dec the dates box and the first FAQ answer both say "has passed"', () => {
    const html = calc('2026-12-16');
    expect(html).toContain(
      'the payment date, <strong>15 December 2026</strong>, has passed'
    );
    expect(html).toContain('15 December 2026, has passed.');
    expect(html).not.toContain('pay as soon as you can');
    expect(html).toContain('A late payment will incur an interest charge');
  });

  it.each([
    '2026-12-14',
    '2026-12-15',
    '2026-12-16',
    '2027-01-15',
    '2027-02-01'
  ])('%s: JSON-LD answers match the visible answers', (day) => {
    const html = calc(day);
    const ld = jsonLdFaq(html);
    expect(ld).not.toBeNull();
    const visible = visibleAnswers(html);
    expect(visible).toHaveLength(7);
    expect(ld.mainEntity.map((q: any) => q.acceptedAnswer.text)).toEqual(
      visible
    );
  });
});

describe('P1-P4 SEO, FAQ JSON-LD, cross-links, weekend guardrail and TrustStrip date', () => {
  it('P1: /cgt-payment-deadlines-ireland renders 5-question visible FAQ matching FAQPage JSON-LD', () => {
    for (const day of ['2026-12-15', '2026-12-18']) {
      const html = deadlines(day);
      const ld = jsonLdFaq(html);
      expect(ld).not.toBeNull();
      expect(ld.mainEntity).toHaveLength(5);
      const vis = visibleAnswers(html);
      expect(vis).toHaveLength(5);
      ld.mainEntity.forEach((entry: { acceptedAnswer: { text: string } }, i: number) => {
        expect(entry.acceptedAnswer.text).toBe(vis[i]);
      });
      expect(html).not.toContain('pay as soon as you can');
    }
    expect(deadlines('2026-12-18')).toContain('What if I missed the 15 December 2026 CGT payment date?');
    expect(deadlines('2026-12-15')).toContain('When is CGT due for January to November 2026 disposals?');
  });

  it('P2: bidirectional in-body cross-links and /exit-tax-ireland note on December article', () => {
    const dlHtml = deadlines('2026-12-18');
    const dlBody = dlHtml.slice(0, dlHtml.indexOf('Related calculators'));
    expect(dlBody).toContain('href="/cgt-december-disposals-31-january"');

    const decHtml = dec('2026-12-18');
    const decBody = decHtml.slice(0, decHtml.indexOf('Related calculators'));
    expect(decBody).toContain('href="/cgt-payment-deadlines-ireland"');
    expect(decBody).toContain('href="/exit-tax-ireland"');
  });

  it('P3: Sunday section on /cgt-payment-deadlines-ireland names Friday 29 January 2027 as our suggestion', () => {
    const html = deadlines('2026-12-18');
    expect(html).toContain('Friday 29 January 2027');
    expect(html).toContain('our suggestion, not a Revenue rule');
  });

  it('P4: all 3 CGT pages show checked 23 Dec 2026 in TrustStrip and cite the Finance (No. 2) Act 2026', () => {
    for (const html of [calc('2026-12-18'), dec('2026-12-18'), deadlines('2026-12-18')]) {
      expect(html).toContain('checked 23 Dec 2026');
      expect(html).not.toContain('checked 30 Nov 2026');
      expect(html).toContain('Finance (No. 2) Act 2026');
      expect(html).not.toMatch(/not law yet|31% provisional/i);
      expect(html).not.toMatch(/Aleksander|Canchaya|McAllen|ACCA|accountant/i);
    }
  });
});
