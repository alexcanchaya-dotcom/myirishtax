import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PortfolioPage from '../../app/portfolio/page';
import EtfVsCgtComparisonHelper from '../../app/exit-tax-ireland/EtfVsCgtComparisonHelper';
import ExitTaxIrelandPage from '../../app/exit-tax-ireland/page';
import ContractorCalculatorClient from '../../app/contractor-calculator/ContractorCalculatorClient';
import { metadata as contractorMetadata } from '../../app/contractor-calculator/page';
import { EXIT_TAX } from '../../lib/exitTax';

// jsdom is not installed. Render the portfolio after loading by starting only its
// loading state as false; all other state keeps its initial value.
jest.mock('react', () => {
  const actual = jest.requireActual('react');
  return {
    ...actual,
    useState: (initial: unknown) => actual.useState(initial === true ? false : initial),
  };
});
jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'authenticated' }),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/portfolio',
}));
jest.mock('../../components/paywall/FeatureGate', () => ({
  FeatureGate: ({ children }: { children: React.ReactNode }) => children,
}));

const plain = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ');

describe.each([
  ['31 December 2026', '2026-12-31T23:59:59Z'],
  ['1 January 2027', '2027-01-01T00:00:00Z'],
])('review follow-up wording on %s (new version)', (_label, time) => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    jest.setSystemTime(new Date(time));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders the portfolio link to the exit tax guide with the rates by year', () => {
    const html = renderToStaticMarkup(<PortfolioPage />);
    const link = html.match(/<a [^>]*href="\/exit-tax-ireland"[^>]*>([\s\S]*?)<\/a>/);
    expect(link).not.toBeNull();
    const law = EXIT_TAX.announced.enacted ? 'Finance (No. 2) Act 2026' : 'Finance Bill';
    expect(plain(link![1]).trim()).toBe('Exit tax: 38% in 2026, 35% from 1 January 2027 (' + law + ')');
    expect(html).not.toContain('38% now');
  });

  it('labels the ETF comparison as 2026 and states the OECD condition', () => {
    const etf = plain(renderToStaticMarkup(<EtfVsCgtComparisonHelper />));
    expect(etf).toContain('2026 gains: ETF exit tax (38%) vs direct shares CGT (31% / 33%)');
    expect(etf).toContain('Exit tax has no exemption, so in this 2026 comparison the ETF pays 38% from the first euro.');
    const exit = plain(renderToStaticMarkup(<ExitTaxIrelandPage />));
    expect(exit).toContain(
      'Equivalent EU, EEA and OECD funds (OECD countries need a double taxation agreement with Ireland), including ETFs taxed under that regime',
    );
  });

  it('uses a neutral contractor label and describes the standard filing rule in metadata', () => {
    const html = renderToStaticMarkup(<ContractorCalculatorClient />);
    expect(plain(html)).toContain('Tax deadlines: your 2025 tax return (Form 11)');
    expect(html).not.toContain('Deadline passed:');
    const meta = JSON.stringify(contractorMetadata);
    expect(meta).toContain('plus preliminary tax due 31 October under the standard rules.');
    expect(meta).not.toContain('18 November');
    expect(html).not.toContain('(18 November if you pay and file on ROS)');
  });
});
