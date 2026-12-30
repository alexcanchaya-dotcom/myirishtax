import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  irishCalendarDay,
  canClaim2022On,
  unclaimedTotalYears,
  unclaimedBreakdownYears
} from '../../lib/rentClaimWindow2022-new-version';

// Same hook stand-in as the 2027 rent tests, so the Irish day can be set directly.
const mockHooks = { active: false, index: 0, state: [] as unknown[] };

jest.mock('react', () => {
  const actual = jest.requireActual('react');
  const mocked = {
    ...actual,
    useState: (init: unknown) => {
      if (!mockHooks.active) return actual.useState(init);
      const i = mockHooks.index++;
      if (!(i in mockHooks.state)) mockHooks.state[i] = init;
      return [mockHooks.state[i], (value: unknown) => { mockHooks.state[i] = value; }];
    },
    useMemo: (fn: () => unknown, deps: unknown[]) => (mockHooks.active ? fn() : actual.useMemo(fn, deps)),
    // Irish day comes from mockHooks.state[3] when set; otherwise unknown (null), so results do not depend on the real date.
    useSyncExternalStore: (_sub: unknown, _client: () => unknown, server: () => unknown) => (mockHooks.active ? (mockHooks.state.length > 3 ? mockHooks.state[3] : null) : server()),
    useEffect: (fn: () => void) => {
      if (!mockHooks.active) actual.useEffect(fn, []);
    }
  };
  return { ...mocked, default: mocked };
});

import RentTaxCreditPage from '../../app/rent-tax-credit/RentTaxCreditClient';

type Node = React.ReactElement<Record<string, any>>;

function walk(node: unknown, visit: (el: Node) => void) {
  if (Array.isArray(node)) {
    node.forEach((n) => walk(n, visit));
    return;
  }
  if (!React.isValidElement(node)) return;
  visit(node as Node);
  walk((node as Node).props.children, visit);
}

function renderWithDay(day: string | null, year = 2026, status = 'single') {
  mockHooks.index = 0;
  mockHooks.state = [18000, year, status, day];
  mockHooks.active = true;
  try {
    return RentTaxCreditPage();
  } finally {
    mockHooks.active = false;
  }
}

function text(node: unknown): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(text).join('');
  if (React.isValidElement(node)) return text((node as Node).props.children);
  return String(node);
}

function select(tree: unknown, label: string, value: string) {
  let field: Node | undefined;
  walk(tree, (el) => {
    if (el.props.label === label && typeof el.props.onChange === 'function') field = el;
  });
  if (!field) throw new Error('missing ' + label);
  field.props.onChange(value);
}

const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

describe('2022 claim deadline on /rent-tax-credit (new version)', () => {
  it('uses the Irish calendar day on both sides of midnight, 31 December 2026 to 1 January 2027', () => {
    // Ireland is on GMT in winter, so Irish midnight is 00:00 UTC.
    expect(irishCalendarDay(new Date('2026-12-31T23:59:59Z'))).toBe('2026-12-31');
    expect(irishCalendarDay(new Date('2027-01-01T00:00:00Z'))).toBe('2027-01-01');
    // A clock in another zone must not change the Irish day: 23:30 UTC on 31 December is already
    // 1 January in zones ahead of Ireland, and 00:30 UTC on 1 January is still 31 December behind it.
    expect(irishCalendarDay(new Date('2026-12-31T23:30:00Z'))).toBe('2026-12-31');
    expect(irishCalendarDay(new Date('2027-01-01T00:30:00Z'))).toBe('2027-01-01');
  });

  it('keeps 2022 claimable through 31 December 2026 and not from 1 January 2027', () => {
    expect(canClaim2022On('2026-12-31')).toBe(true);
    expect(canClaim2022On('2027-01-01')).toBe(false);
    expect(canClaim2022On(null)).toBeNull();
    expect(unclaimedTotalYears(true)).toEqual([2022, 2023, 2024, 2025, 2026]);
    expect(unclaimedTotalYears(null)).toEqual([2022, 2023, 2024, 2025, 2026]);
    expect(unclaimedTotalYears(false)).toEqual([2023, 2024, 2025, 2026, 2027]);
    expect(unclaimedBreakdownYears(true)).toEqual([2022, 2023, 2024, 2025, 2026]);
    expect(unclaimedBreakdownYears(false)).toEqual([2022, 2023, 2024, 2025, 2026, 2027]);
    expect(unclaimedBreakdownYears(null)).toEqual([2022, 2023, 2024, 2025, 2026, 2027]);
  });

  it('on 31 December 2026 the unclaimed total still includes 2022', () => {
    const t = text(renderWithDay('2026-12-31'));
    expect(t).toContain('You could claim up to (2022–2026, including the current year)€4,000');
    expect(t).not.toContain('In the total from 1 January 2027');
    expect(t).toContain("If you haven't claimed for 2022–2026");
    expect(t).not.toContain('No longer claimable');
    const joint = text(renderWithDay('2026-12-31', 2026, 'jointly'));
    expect(joint).toContain('You could claim up to (2022–2026, including the current year)€8,000');
  });

  it('from 1 January 2027 the unclaimed total drops 2022, adds the current year 2027, and 2022 is marked not claimable', () => {
    const t = text(renderWithDay('2027-01-01'));
    expect(t).toContain('You could claim up to (2023–2026, plus an estimate for 2027)€4,650');
    expect(t).toContain("If you haven't claimed for 2023–2026, here's what you could still recover, plus an estimate for 2027. The 2027 amount assumes you pay the rent you entered by the end of 2027.");
    expect(t).not.toContain('could still recover. The total covers the past years 2023 to 2026 and the current year, 2027');
    expect(t).toContain('2027€1,150');
    expect(t).not.toContain('(2022–2026, including the current year)');
    expect(t).toContain('No longer claimable');
    expect(t).toContain('2022€500');
    const joint = text(renderWithDay('2027-01-01', 2026, 'jointly'));
    expect(joint).toContain('You could claim up to (2023–2026, plus an estimate for 2027)€9,300');
  });

  it('a 2022 calculation stays available after the deadline but is not described as claimable', () => {
    mockHooks.index = 0;
    mockHooks.state = [18000, 2022, 'single', '2027-01-01'];
    mockHooks.active = true;
    const closed = text(RentTaxCreditPage());
    expect(closed).toContain('Credit for 2022 (no longer claimable)');
    expect(closed).toContain('Credit for 2022, which can no longer be claimed');
    expect(closed).not.toContain('Credit you can claim (2022)');
    expect(closed).not.toContain('Tax credit claimable for 2022');
    expect(closed).toContain('€500');

    mockHooks.index = 0;
    mockHooks.state = [18000, 2022, 'single', '2026-12-31'];
    const open = text(RentTaxCreditPage());
    mockHooks.active = false;
    expect(open).toContain('Credit you can claim (2022)');
    expect(open).toContain('Tax credit claimable for 2022');
  });

  it('static HTML does not freeze a date: it shows wording true on both sides of the deadline', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-31T12:00:00Z'));
    const before = plain(renderToStaticMarkup(<RentTaxCreditPage />));
    jest.setSystemTime(new Date('2027-01-01T12:00:00Z'));
    const after = plain(renderToStaticMarkup(<RentTaxCreditPage />));
    jest.useRealTimers();
    expect(after).toBe(before);
    expect(before).toContain('During 2026, you could claim up to (2022–2026, including the current year) €4,000');
    expect(before).toContain('From 1 January 2027, you could claim up to (2023–2026, plus an estimate for 2027) €4,650');
    expect(before).toContain("The current year's amount assumes you pay the rent you entered by the end of that year.");
    expect(before).toContain('Sources above checked Sun 4 Oct 2026.');
    expect(before).toContain('Department of Finance release checked Wed 30 Dec 2026.');
    expect(before).toContain('Department of Finance – Rent Tax Credit to rise to €2,300 for couples from New Year');
    expect(before).toContain('In the total from 1 January 2027');
    expect(before).toContain('Claim for the current year, step by step');
    expect(before).not.toContain('Claim for this year (2026)');
    expect(before).not.toContain('claim for 2026 in-year');
    expect(before).toContain(
      'Revenue\'s guide for 2026 says that if you are self-assessed and also have PAYE income'
    );
    expect(before).toContain('You can also wait and claim the current year on that year\'s Income Tax Return after the year ends.');
    expect(before).not.toContain('Right now you can claim 2022');
    expect(before).not.toContain('past years (2022 to 2025)');
    expect(before).toContain(
      'During 2026, the past years you can still review are 2022 to 2025. During 2027, they are 2023 to 2026.'
    );
    expect(before).toContain(
      'The deadline for a 2022 claim is 31 December 2026; from 1 January 2027, 2022 can no longer be claimed.'
    );
    expect(before).toContain('From 1 January 2027, 2022 can no longer be claimed.');
  });
});
