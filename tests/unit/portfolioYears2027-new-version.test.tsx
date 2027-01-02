import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PortfolioPage from '@/app/portfolio/page';

// Render the loaded portfolio view, which normally appears after the browser fetches data.
jest.mock('react', () => {
  const actual = jest.requireActual('react');
  return {
    ...actual,
    useState: (initial: unknown) => actual.useState(initial === true ? false : initial),
  };
});
jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'authenticated' }),
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@/components/paywall/FeatureGate', () => ({
  FeatureGate: ({ children }: { children: React.ReactNode }) => children,
}));

describe('portfolio year selector (new version)', () => {
  beforeEach(() => jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] }));
  afterEach(() => jest.useRealTimers());

  it.each([
    ['2026-12-31T23:59:59Z', 2026],
    ['2027-01-01T00:00:00Z', 2027],
    ['2027-02-01T00:00:00Z', 2027],
  ])('%s shows and selects the initial year', (at, year) => {
    jest.setSystemTime(new Date(at as string));
    const html = renderToStaticMarkup(<PortfolioPage />);
    expect(html.replace(/<!-- -->/g, '')).toContain('Tax Year: ' + year);
    const select = /<select[^>]*>([\s\S]*?)<\/select>/.exec(html);
    expect(select).not.toBeNull();
    expect(select![1]).toContain('<option value="2027"');
    expect(select![1]).toContain('<option value="' + year + '" selected="">' + year + '</option>');
  });
});
