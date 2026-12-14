import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CGT_ARTICLE_TITLE,
  CGT_ARTICLE_TITLE_SWITCHED,
  CGT_CALC_DESCRIPTION,
  CGT_CALC_DESCRIPTION_SWITCHED,
  CGT_CALC_TITLE,
  CGT_CALC_TITLE_SWITCHED,
  CGT_FAQ_WHEN_ANSWER,
  CGT_FAQ_WHEN_ANSWER_SWITCHED,
  CGT_HOME_LINK,
  CGT_HOME_LINK_SWITCHED,
  cgtArticleTitle,
  cgtCalcDescription,
  cgtCalcTitle,
  cgtFaqWhenAnswer,
  cgtHomeLinkText,
  cgtSwitchedToJanuary,
} from '../../lib/billing/cgtPublicCopy';
import { CgtHomeLinkText } from '../../components/cgt/CgtHomeLinkText';
import { CgtDatesBox } from '../../components/cgt/CgtDatesBox';
import CapitalGainsTaxClient from '../../app/capital-gains-tax-calculator/CapitalGainsTaxClient';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const DEC_14 = '2026-12-14T12:00:00Z';
const DEC_16 = '2026-12-16T12:00:00Z';

describe('public CGT copy: 14 Dec 2026 (before the switch)', () => {
  it('keeps the wording as built', () => {
    expect(cgtSwitchedToJanuary(DEC_14)).toBe(false);
    expect(cgtCalcTitle(DEC_14)).toBe(CGT_CALC_TITLE);
    expect(cgtCalcDescription(DEC_14)).toBe(CGT_CALC_DESCRIPTION);
    expect(cgtArticleTitle(DEC_14)).toBe(CGT_ARTICLE_TITLE);
    expect(cgtHomeLinkText(DEC_14)).toBe(CGT_HOME_LINK);
    expect(cgtFaqWhenAnswer(DEC_14)).toBe(CGT_FAQ_WHEN_ANSWER);
    expect(text(renderToStaticMarkup(<CgtHomeLinkText now={DEC_14} />))).toBe(CGT_HOME_LINK);
    expect(text(renderToStaticMarkup(<CgtDatesBox now={DEC_14} />))).toContain('pay by 15 December 2026');
  });

  it('15 Dec 2026 is still before the switch, including 23:59 Irish time', () => {
    expect(cgtSwitchedToJanuary('2026-12-15T12:00:00Z')).toBe(false);
    expect(cgtSwitchedToJanuary('2026-12-15T23:59:59Z')).toBe(false);
  });
});

describe('public CGT copy: 16 Dec 2026 (after the switch)', () => {
  it('switches at midnight Irish time on 16 Dec', () => {
    expect(cgtSwitchedToJanuary('2026-12-16T00:00:00Z')).toBe(true);
  });

  it('titles, description and home link lead with 31 January and no longer say "Pay by 15 Dec"', () => {
    expect(cgtCalcTitle(DEC_16)).toBe(CGT_CALC_TITLE_SWITCHED);
    expect(cgtCalcDescription(DEC_16)).toBe(CGT_CALC_DESCRIPTION_SWITCHED);
    expect(cgtArticleTitle(DEC_16)).toBe(CGT_ARTICLE_TITLE_SWITCHED);
    expect(cgtHomeLinkText(DEC_16)).toBe(CGT_HOME_LINK_SWITCHED);
    expect(text(renderToStaticMarkup(<CgtHomeLinkText now={DEC_16} />))).toBe(CGT_HOME_LINK_SWITCHED);
    for (const s of [CGT_CALC_TITLE_SWITCHED, CGT_CALC_DESCRIPTION_SWITCHED, CGT_ARTICLE_TITLE_SWITCHED, CGT_HOME_LINK_SWITCHED]) {
      expect(s).toContain('31 Jan');
      expect(s).not.toMatch(/15 Dec/);
    }
  });

  it('FAQ answer leads with 31 January 2027 and says the 15 December 2026 date has passed, pointing to Revenue', () => {
    const a = cgtFaqWhenAnswer(DEC_16);
    expect(a).toBe(CGT_FAQ_WHEN_ANSWER_SWITCHED);
    expect(a.indexOf('31 January 2027')).toBeLessThan(a.indexOf('15 December 2026'));
    expect(a).toContain('which has passed');
    expect(a).toContain('Revenue page on when and how to pay and file CGT');
    expect(a).not.toMatch(/interest|%|penalt/i);
  });

  it('dates box leads with 31 January 2027 and says 15 December 2026 has passed', () => {
    const t = text(renderToStaticMarkup(<CgtDatesBox now={DEC_16} />));
    expect(t.indexOf('31 January 2027')).toBeLessThan(t.indexOf('15 December 2026'));
    expect(t).toContain('which has passed');
  });

  it('stays switched through 31 Jan 2027 and resets on 1 Feb 2027', () => {
    expect(cgtSwitchedToJanuary('2027-01-31T23:59:59Z')).toBe(true);
    expect(cgtSwitchedToJanuary('2027-02-01T00:00:00Z')).toBe(false);
  });
});

describe('pages are revalidated hourly and the FAQ structured data uses the same items as the visible FAQ', () => {
  it('calculator and deadlines article export revalidate = 3600 and date-aware metadata', () => {
    for (const p of ['app/capital-gains-tax-calculator/page.tsx', 'app/cgt-payment-deadlines-ireland/page.tsx']) {
      expect(read(p)).toContain('export const revalidate = 3600;');
      expect(read(p)).toContain('export function generateMetadata()');
    }
  });

  it('home page renders the date-aware link text', () => {
    expect(read('app/HomeClient.tsx')).toContain('<CgtHomeLinkText />');
  });

  it('server render of the calculator has one FAQ JSON-LD whose first answer matches the visible first answer', () => {
    const html = renderToStaticMarkup(<CapitalGainsTaxClient />);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const faq = blocks.filter((b) => b['@type'] === 'FAQPage');
    expect(faq).toHaveLength(1);
    const first = faq[0].mainEntity[0].acceptedAnswer.text;
    expect(first).toBe(CGT_FAQ_WHEN_ANSWER);
    expect(text(html)).toContain(first);
  });

  it('the FAQ list is built once and passed to the shared Faq component, which writes both the visible answers and the JSON-LD', () => {
    const client = read('app/capital-gains-tax-calculator/CapitalGainsTaxClient.tsx');
    expect(client).toContain('<Faq items={faqItems} />');
    expect(client).toContain('cgtFaqWhenAnswer(faqNow)');
  });
});
