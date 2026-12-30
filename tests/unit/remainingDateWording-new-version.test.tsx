import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ContractorCalculatorClient from '../../app/contractor-calculator/ContractorCalculatorClient';
import SecondIncomeForm12Page from '../../app/second-income-form-12/page';
import ExitTaxIrelandPage, { metadata as exitMetadata } from '../../app/exit-tax-ireland/page';
import AutoEnrolmentCalculatorClient from '../../app/auto-enrolment-calculator/AutoEnrolmentCalculatorClient';

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));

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
])('remaining date wording on %s (new version)', (_label, time) => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    jest.setSystemTime(new Date(time));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('describes the 2025 Form 11 deadline as past and gives the next standard date', () => {
    const html = renderToStaticMarkup(<ContractorCalculatorClient />);
    const text = plain(html);
    expect(text).toContain('your 2025 tax return (Form 11) and 2026 preliminary tax were due by Saturday 31 October 2026.');
    expect(text).toContain('The extended date to pay and file on ROS was Wednesday 18 November 2026.');
    expect(text).toContain('The 2025 return (Form 11) and 2026 preliminary tax were due by 31 October 2026.');
    expect(html).toContain('For people who both paid and filed on ROS, the date was 18 November 2026.');
    expect(text).toContain('31 October 2027');
    expect(html).not.toContain('preliminary tax are due by 31 October 2026');
    expect(text).not.toContain('the date is');
  });

  it('describes the 2025 Form 12 and Form 11 deadlines as past on the second-income page and in its FAQ data', () => {
    const html = renderToStaticMarkup(<SecondIncomeForm12Page />);
    const text = plain(html);
    expect(text).toContain('Form 12 for 2025: was due by 31 October 2026.');
    expect(text).toContain('Form 11 for 2025: was due by 31 October 2026.');
    expect(text).toContain('the deadline was 18 November 2026. Preliminary tax for 2026 was due at the same time.');
    expect(text).toContain('For the current year:');
    expect(text).not.toContain('For this year (2026)');
    expect(text).toContain('31 October 2027');
    const ld = Array.from(html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g), (m) => m[1]).join(' ');
    expect(ld).toContain('Form 12 and Form 11 for 2025 were due by 31 October 2026');
    expect(html).not.toContain('Form 12 and Form 11 for 2025 are due by');
  });

  it('labels exit tax rates by year without changing the rates', () => {
    const html = renderToStaticMarkup(<ExitTaxIrelandPage />);
    const text = plain(html);
    expect(text).toContain('Exit tax in Ireland: 38% in 2026, 35% from 1 January 2027');
    expect(text).toContain('For individuals the 2026 rate is 38% (from 1 January 2026 to 31 December 2026).');
    expect(text).toContain('Tax at 38% (2026)');
    expect(text).toContain('Tax at 35% (from 1 January 2027)');
    expect(text).toContain('€3,800');
    expect(text).toContain('€3,500');
    expect(html).not.toContain('38% now');
    expect(text).not.toContain('Once the 35% rate is in force');
    expect(html).not.toContain('For individuals the rate is 38% since');
    const meta = JSON.stringify(exitMetadata);
    expect(meta).toContain('Exit tax in Ireland: 38% in 2026, 35% from 1 January 2027');
    expect(meta).toContain('life assurance policies is 38% in 2026.');
    expect(meta).not.toContain('38% now');
  });

  it('labels the auto-enrolment breakdown as 2026', () => {
    const text = plain(renderToStaticMarkup(<AutoEnrolmentCalculatorClient />));
    expect(text).toContain('2026 Contribution Breakdown');
    expect(text).not.toContain('Current Year Contribution Breakdown (2026)');
  });
});
