import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const mockHooks = { active: false, index: 0, state: [] as unknown[] };

jest.mock('react', () => {
  const actual = jest.requireActual('react');
  const mocked = {
    ...actual,
    useState: (init: unknown) => {
      if (!mockHooks.active) return actual.useState(init);
      const i = mockHooks.index++;
      if (!(i in mockHooks.state)) mockHooks.state[i] = init;
      return [
        mockHooks.state[i],
        (value: unknown) => {
          mockHooks.state[i] = value;
        }
      ];
    },
    useMemo: (fn: () => unknown, deps: unknown[]) =>
      mockHooks.active ? fn() : actual.useMemo(fn, deps),
    // Irish day comes from mockHooks.state[3] when set; otherwise unknown (null), so results do not depend on the real date.
    useSyncExternalStore: (_sub: unknown, _client: () => unknown, server: () => unknown) => (mockHooks.active ? (mockHooks.state.length > 3 ? mockHooks.state[3] : null) : server()),
    useId: () => (mockHooks.active ? 'mock-id' : actual.useId()),
    useEffect: (fn: () => void, deps?: unknown[]) => {
      if (!mockHooks.active) actual.useEffect(fn, deps);
    }
  };
  return { ...mocked, default: mocked };
});

import RentTaxCreditPage, {
  calcRentCredit
} from '../../app/rent-tax-credit/RentTaxCreditClient';
import { metadata } from '../../app/rent-tax-credit/page';

type Node = React.ReactElement<Record<string, any>>;

function walk(node: unknown, visit: (el: Node) => void) {
  if (Array.isArray(node)) {
    node.forEach((n) => walk(n, visit));
    return;
  }
  if (!React.isValidElement(node)) return;
  const el = node as Node;
  visit(el);
  walk(el.props.children, visit);
}

function renderInteractive() {
  mockHooks.index = 0;
  mockHooks.active = true;
  try {
    return RentTaxCreditPage();
  } finally {
    mockHooks.active = false;
  }
}

function find(tree: unknown, label: string): Node {
  let found: Node | undefined;
  walk(tree, (el) => {
    if (el.props.label === label && typeof el.props.onChange === 'function')
      found = el;
  });
  if (!found) throw new Error('Field not found: ' + label);
  return found;
}

function allText(node: unknown): string {
  if (node === null || node === undefined || typeof node === 'boolean')
    return '';
  if (Array.isArray(node)) return node.map(allText).join('');
  if (React.isValidElement(node)) return allText((node as Node).props.children);
  return String(node);
}

function hero(tree: unknown): string {
  let out = '';
  walk(tree, (el) => {
    if (
      el.type === 'div' &&
      el.props.className === 'text-5xl font-bold text-orange-600 mb-1'
    )
      out = allText(el.props.children);
  });
  return out;
}

function set(label: string, value: string | number) {
  find(renderInteractive(), label).props.onChange(value);
}

const euro = (n: number) => '€' + n.toLocaleString('en-IE');
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

beforeEach(() => {
  mockHooks.state = [];
});

describe('rent tax credit 2027 (new version)', () => {
  it.each([
    ['single', 0, 0, 1150, 0],
    ['single', 3000, 600, 1150, 600],
    ['single', 5000, 1000, 1150, 1000],
    ['single', 5745, 1149, 1150, 1149],
    ['single', 5750, 1150, 1150, 1150],
    ['single', 5755, 1151, 1150, 1150],
    ['single', 18000, 3600, 1150, 1150],
    ['jointly', 0, 0, 2300, 0],
    ['jointly', 6000, 1200, 2300, 1200],
    ['jointly', 10000, 2000, 2300, 2000],
    ['jointly', 11495, 2299, 2300, 2299],
    ['jointly', 11500, 2300, 2300, 2300],
    ['jointly', 11505, 2301, 2300, 2300],
    ['jointly', 18000, 3600, 2300, 2300]
  ] as const)(
    '%s, rent €%i gives 20%% = €%i capped at €%i => €%i',
    (status, rent, twenty, max, credit) => {
      expect(calcRentCredit(rent, 2027, status)).toEqual({
        twentyPercent: twenty,
        maxCredit: max,
        creditClaimed: credit
      });
    }
  );

  const older = [2022, 2023, 2024, 2025, 2026] as const;
  const oldCaps: Record<(typeof older)[number], [number, number]> = {
    2022: [500, 1000],
    2023: [500, 1000],
    2024: [1000, 2000],
    2025: [1000, 2000],
    2026: [1000, 2000]
  };

  it.each(older)(
    'keeps %i results unchanged below, at and above its caps',
    (year) => {
      for (const [status, cap] of [
        ['single', oldCaps[year][0]],
        ['jointly', oldCaps[year][1]]
      ] as const) {
        for (const rent of [
          0,
          1000,
          cap * 5 - 5,
          cap * 5,
          cap * 5 + 5,
          5750,
          11500,
          18000
        ]) {
          const twentyPercent = Math.round(rent * 0.2);
          expect(calcRentCredit(rent, year, status)).toEqual({
            twentyPercent,
            maxCredit: cap,
            creditClaimed: Math.min(twentyPercent, cap)
          });
        }
      }
    }
  );

  it('keeps existing whole-euro rounding and fallback for unsupported years', () => {
    expect(calcRentCredit(1002.4, 2026, 'single').twentyPercent).toBe(200);
    expect(calcRentCredit(1002.5, 2026, 'single').creditClaimed).toBe(201);
    expect(calcRentCredit(18000, 2021, 'single')).toEqual(
      calcRentCredit(18000, 2026, 'single')
    );
  });

  it('defaults to 2026 and offers 2022 through 2027 in the tax year selector', () => {
    const year = find(renderInteractive(), 'Tax Year');
    expect(year.props.value).toBe(2026);
    expect(year.props.options.map((o: { value: number }) => o.value)).toEqual([
      2022, 2023, 2024, 2025, 2026, 2027
    ]);
    expect(hero(renderInteractive())).toBe('€1,000');
  });

  it('shows the selected 2027 result and restores earlier results when switching back', () => {
    const cases = [
      ['single', 5745, 1149],
      ['single', 5750, 1150],
      ['single', 5755, 1150],
      ['jointly', 11495, 2299],
      ['jointly', 11500, 2300],
      ['jointly', 11505, 2300]
    ] as const;
    for (const [status, rent, credit] of cases) {
      set('Tax Year', '2027');
      set('Filing Status', status);
      set('Rent you paid in the year (€)', rent);
      const tree = renderInteractive();
      expect(hero(tree)).toBe(euro(credit));
      expect(allText(tree)).toContain('Your 2027 Credit');
    }
    set('Rent you paid in the year (€)', 18000);
    for (const year of older) {
      set('Tax Year', String(year));
      set('Filing Status', 'single');
      expect(hero(renderInteractive())).toBe(euro(oldCaps[year][0]));
      set('Filing Status', 'jointly');
      expect(hero(renderInteractive())).toBe(euro(oldCaps[year][1]));
    }
  });

  it('before the Irish day is known, shows both unclaimed-credits totals (2022–2026 and 2023–2027)', () => {
    set('Tax Year', '2027');
    let tree = renderInteractive();
    const text = allText(tree);
    expect(text).toContain('During 2026, you could claim up to (2022–2026, including the current year)€4,000');
    expect(text).toContain('From 1 January 2027, you could claim up to (2023–2027, including the current year)€4,650');
    set('Filing Status', 'jointly');
    tree = renderInteractive();
    const joint = allText(tree);
    expect(joint).toContain('During 2026, you could claim up to (2022–2026, including the current year)€8,000');
    expect(joint).toContain('From 1 January 2027, you could claim up to (2023–2027, including the current year)€9,300');
  });

  it('keeps visible copy, metadata, FAQ and JSON-LD consistent with 2027', () => {
    const html = renderToStaticMarkup(<RentTaxCreditPage />);
    const ld = [
      ...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)
    ].map((m) => JSON.parse(m[1]));
    const faq = ld.filter((x) => x['@type'] === 'FAQPage');
    const app = ld.filter((x) => x['@type'] === 'WebApplication');
    expect(faq).toHaveLength(1);
    expect(app).toHaveLength(1);

    const visible = plain(html.replace(/<script[\s\S]*?<\/script>/g, ''));
    expect(visible).toContain(
      'See how much the rent tax credit is for 2022–2027.'
    );
    expect(visible).toContain('Budget 2027 update');
    expect(visible).toContain('31 December 2031');

    const entities = faq[0].mainEntity as {
      name: string;
      acceptedAnswer: { text: string };
    }[];
    const faqText = entities.map((e) => e.acceptedAnswer.text).join(' ');
    const description = String(metadata.description);
    for (const t of [
      visible,
      faqText,
      app[0].description as string,
      description
    ]) {
      expect(t).toContain('2027');
      expect(t).toContain('€1,150');
      expect(t).toContain('€2,300');
    }
    for (const e of entities) {
      expect(visible).toContain(e.name);
      expect(visible).toContain(e.acceptedAnswer.text);
    }
    expect(visible).not.toContain('The credit amounts remain at');
    expect(visible).not.toContain('(for 2024 onwards)');
  });
});
