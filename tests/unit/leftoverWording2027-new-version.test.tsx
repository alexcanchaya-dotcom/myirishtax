import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import RentARoomReliefPage, { metadata as rentMetadata } from '@/app/rent-a-room-relief/page';
import SecondIncomePage from '@/app/second-income-form-12/page';
import RentTaxCreditClient from '@/app/rent-tax-credit/RentTaxCreditClient';
import AboutPage from '@/app/about/page';
import IrishIsaCalculator from '@/app/savings-and-investment-account-ireland/IrishIsaCalculator';
import SavingsPage from '@/app/savings-and-investment-account-ireland/page';
import { Faq } from '@/components/Faq';
import { PortfolioCgtDeadline, PreliminaryTaxLabel } from '@/components/DeadlineWording-new-version';
import { TAKE_HOME_FAQ } from '@/lib/faq/calculatorFaqs';
import { getDefaultTaxYear, listSupportedYears } from '@/lib/config/taxYearConfig';
import { irishDayNewVersion, rentClaimDeadlineText } from '@/lib/deadlineWording-new-version';
import { cgtPaymentDueDatesForTaxYear, formatIrishDate } from '@/lib/taxEngine/cgtRate';

function portfolioText(taxYear: number): string {
  const due = cgtPaymentDueDatesForTaxYear(taxYear);
  return renderToStaticMarkup(
    <PortfolioCgtDeadline
      taxYear={taxYear}
      due={due}
      labels={{ janToNov: formatIrishDate(due.janToNov), december: formatIrishDate(due.december) }}
    />
  );
}
import { calculateContractorTax } from '@/lib/taxEngine/contractorCalculator';
import { IRISH_SIA_RULES } from '@/lib/irishIsa';

const decode = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

describe('leftover 2027 wording (new version)', () => {
  it('gives the Rent-a-Room limit for each period and keeps the whole-amount rule', () => {
    const related = decode(renderToStaticMarkup(<RelatedCalculators current="take-home" />));
    expect(related).toContain('Tax-free rent from a room in your home, up to €14,000 in 2026, €16,000 from 2027.');
    const page = decode(renderToStaticMarkup(<RentARoomReliefPage />));
    expect(page).toContain('€14,000 or less in 2026, or €16,000 or less from 2027');
    expect(page).toContain('Go over the limit and the whole amount is taxed');
    expect(String(rentMetadata.description)).toContain('€14,000 in 2026, €16,000 from 2027');

    const second = decode(renderToStaticMarkup(<SecondIncomePage />));
    expect(second).toContain('€14,000 or less in 2026, or €16,000 or less from 2027');
    expect(second).toContain('€14,000 limit in 2026, €16,000 from 2027, whole amount taxed if over');
    expect(second).toContain('Go over and the whole amount is taxed, not just the excess.');
  });

  it('lists the available calculator years on the home FAQ, its JSON-LD and About', () => {
    const years = listSupportedYears();
    expect(years).toContain(2027);
    const answer = TAKE_HOME_FAQ.find((f) => f.q === 'Which tax year does it use?')!.a;
    expect(answer).toBe(
      'The ' + getDefaultTaxYear() + ' tax year by default. You can switch to 2027, 2025, 2024 or 2023 in the Tax year box.'
    );
    expect(getDefaultTaxYear()).toBe(2026);
    const html = renderToStaticMarkup(<Faq items={TAKE_HOME_FAQ} />);
    const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
    expect(ld).not.toBeNull();
    const data = JSON.parse(ld![1]);
    expect(data.mainEntity.find((q: { name: string }) => q.name === 'Which tax year does it use?').acceptedAnswer.text).toBe(answer);
    const about = decode(renderToStaticMarkup(<AboutPage />));
    for (const y of years) expect(about).toContain(String(y));
    expect(about).toContain('2027, 2025, 2024 and 2023 are also available');
  });

  it('names the enacted Act in savings calculator labels without changing rates', () => {
    const calc = renderToStaticMarkup(<IrishIsaCalculator />);
    expect(calc).toContain('35% — Finance (No. 2) Act 2026 (from 1 Jan 2027)');
    expect(calc).toContain('31% — From 7 Oct 2026 (Finance (No. 2) Act 2026)');
    expect(calc).toContain('Finance (No. 2) Act 2026 · Launches 1 Jul 2027');
    expect(decode(calc)).toContain('Finance (No. 2) Act 2026 uses the average of daily values');
    expect(calc).toContain('value="' + String(IRISH_SIA_RULES.etfExitTax2027Bill) + '"');
    expect(calc).toContain('value="' + String(IRISH_SIA_RULES.cgtRateFromOct2026) + '"');
    expect(IRISH_SIA_RULES.etfExitTax2027Bill).toBe(0.35);
    expect(IRISH_SIA_RULES.cgtRateFromOct2026).toBe(0.31);
    expect(renderToStaticMarkup(<SavingsPage />)).toContain('Finance (No. 2) Act 2026 rule');
  });
});

describe('leftover deadline wording by Irish date (new version)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const cases = [
    { name: '31 Dec 2026', at: '2026-12-31T23:59:59Z', rentPassed: false, decemberPassed: false, year: 2026 },
    { name: '1 Jan 2027', at: '2027-01-01T00:00:00Z', rentPassed: true, decemberPassed: false, year: 2027 },
    { name: '31 Jan 2027', at: '2027-01-31T23:59:59Z', rentPassed: true, decemberPassed: false, year: 2027 },
    { name: '1 Feb 2027', at: '2027-02-01T00:00:00Z', rentPassed: true, decemberPassed: true, year: 2027 },
  ];

  it.each(cases)('$name', ({ at, rentPassed, decemberPassed, year }) => {
    jest.setSystemTime(new Date(at));
    expect(irishDayNewVersion()).toBe(at.slice(0, 10));

    const cgt = decode(portfolioText(2026));
    expect(cgt).toContain('CGT on disposals from 1 January to 30 November 2026 was due by 15 December 2026.');
    expect(cgt).toContain('CGT on December 2026 disposals ' + (decemberPassed ? 'was due' : 'is due') + ' by 31 January 2027.');

    const future = decode(portfolioText(2027));
    expect(future).toBe(
      'CGT on disposals from 1 January to 30 November 2027 is due by 15 December 2027. CGT on December 2027 disposals is due by 31 January 2028.'
    );

    const rent = decode(renderToStaticMarkup(<RentTaxCreditClient />));
    expect(rent).toContain('2022 claimDeadline: 31 December 2026');
    expect(rent).not.toContain('31 December 2026 (passed)');
    expect(rentClaimDeadlineText('2022', '31 December 2026', irishDayNewVersion())).toBe(
      'Deadline: 31 December 2026' + (rentPassed ? ' (passed)' : '')
    );
    expect(rentClaimDeadlineText('2023', '31 December 2027', irishDayNewVersion())).toBe('Deadline: 31 December 2027');
    expect(rent).toContain('2023 claimDeadline: 31 December 2027');
    expect(rent).not.toContain('31 December 2027 (passed)');

    const result = calculateContractorTax({
      grossIncome: 80000, expenses: 12000, taxYear: 2026, maritalStatus: 'single', previousYearTax: 10000,
    });
    expect(result.preliminaryTax!.dueDate).toBe('October 31, 2026');
    const dueDate = result.preliminaryTax!.dueDate;
    expect(decode(renderToStaticMarkup(<PreliminaryTaxLabel dueDate={dueDate} part="heading" />))).toBe('Preliminary Tax');
    expect(decode(renderToStaticMarkup(<PreliminaryTaxLabel dueDate={dueDate} part="date" />))).toBe('Was due: October 31, 2026');
    expect(at).toContain(String(year));
  });

  it('keeps present tense on the deadline day itself', () => {
    jest.setSystemTime(new Date('2026-10-31T23:30:00Z'));
    expect(decode(renderToStaticMarkup(<PreliminaryTaxLabel dueDate="October 31, 2026" part="heading" />))).toBe('Preliminary Tax Due');
    expect(decode(renderToStaticMarkup(<PreliminaryTaxLabel dueDate="October 31, 2026" part="date" />))).toBe('Due: October 31, 2026');
    jest.setSystemTime(new Date('2026-11-01T00:00:00Z'));
    expect(decode(renderToStaticMarkup(<PreliminaryTaxLabel dueDate="October 31, 2026" part="date" />))).toBe('Was due: October 31, 2026');

    jest.setSystemTime(new Date('2026-12-15T12:00:00Z'));
    expect(decode(portfolioText(2026))).toContain('30 November 2026 is due by 15 December 2026');
    jest.setSystemTime(new Date('2026-12-16T00:00:00Z'));
    expect(decode(portfolioText(2026))).toContain('30 November 2026 was due by 15 December 2026');
  });

  it('uses Irish summer time', () => {
    expect(irishDayNewVersion(new Date('2027-03-28T23:30:00Z'))).toBe('2027-03-29');
    expect(irishDayNewVersion(new Date('2027-03-28T22:30:00Z'))).toBe('2027-03-28');
  });
});
