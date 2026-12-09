import fs from 'fs';
import path from 'path';
import {
  calculateTuitionFeesRelief,
  DISREGARD_2026_ENHANCED,
  DISREGARD_CURRENT,
} from '@/lib/tuitionFeesRelief';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const FT = false;
const PT = true;

describe('tuition fees relief: Revenue worked examples (disregard in force today)', () => {
  it('Example 1 (Mary): €3,000 student contribution, full-time, nil relief; levy and capitation fees left out', () => {
    const r = calculateTuitionFeesRelief({ courses: [{ fees: 3_000, partTime: FT }], taxYear: '2025-or-earlier' });
    expect(r.totalQualifying).toBe(3_000);
    expect(r.current.reliefBase).toBe(0);
    expect(r.current.relief).toBe(0);
    expect(r.enhanced).toBeNull();
  });

  it('Example 2 (John): €8,500 qualifying, capped at €7,000, less €3,000 = €4,000, relief €800', () => {
    const r = calculateTuitionFeesRelief({ courses: [{ fees: 8_500, partTime: FT }], taxYear: '2025-or-earlier' });
    expect(r.qualifyingPerCourse).toEqual([7_000]);
    expect(r.overCap).toBe(1_500);
    expect(r.current).toEqual({ disregard: 3_000, reliefBase: 4_000, relief: 800 });
  });

  it('Example 3 (Oscar): Sam €9,000 full-time (€7,000) + Alan €3,500 part-time = €10,500, one full-time disregard, relief €1,500', () => {
    const r = calculateTuitionFeesRelief({
      courses: [
        { fees: 9_000, partTime: FT },
        { fees: 3_500, partTime: PT },
      ],
      taxYear: '2025-or-earlier',
    });
    expect(r.totalQualifying).toBe(10_500);
    expect(r.fullTimeDisregard).toBe(true);
    expect(r.current).toEqual({ disregard: 3_000, reliefBase: 7_500, relief: 1_500 });
  });

  it('Example 4 (Leanne): €9,000 part-time, capped at €7,000, less €1,500 = €5,500, relief €1,100', () => {
    const r = calculateTuitionFeesRelief({ courses: [{ fees: 9_000, partTime: PT }], taxYear: '2025-or-earlier' });
    expect(r.fullTimeDisregard).toBe(false);
    expect(r.current).toEqual({ disregard: 1_500, reliefBase: 5_500, relief: 1_100 });
  });

  it('Example 5 (Josh): €8,000 and €9,000 full-time, each capped at €7,000 = €14,000, less €3,000 = €11,000, relief €2,200', () => {
    const r = calculateTuitionFeesRelief({
      courses: [
        { fees: 8_000, partTime: FT },
        { fees: 9_000, partTime: FT },
      ],
      taxYear: '2025-or-earlier',
    });
    expect(r.totalQualifying).toBe(14_000);
    expect(r.current).toEqual({ disregard: 3_000, reliefBase: 11_000, relief: 2_200 });
  });
});

describe('tuition fees relief: 2026 and edge cases', () => {
  it('2026 shows today’s disregard plus the planned €2,350 / €1,175 one (Finance (No. 2) Bill 2026, not yet law)', () => {
    expect(DISREGARD_CURRENT).toEqual({ fullTime: 3_000, partTime: 1_500 });
    expect(DISREGARD_2026_ENHANCED).toEqual({ fullTime: 2_350, partTime: 1_175 });
    const ft = calculateTuitionFeesRelief({ courses: [{ fees: 8_500, partTime: FT }], taxYear: '2026' });
    expect(ft.current.relief).toBe(800);
    expect(ft.enhanced).toEqual({ disregard: 2_350, reliefBase: 4_650, relief: 930 });
    // "up to an additional €130 for full-time, €65 for part-time" (Department of Finance, 20 Nov 2026)
    expect(ft.enhanced!.relief - ft.current.relief).toBe(130);
    const pt = calculateTuitionFeesRelief({ courses: [{ fees: 7_000, partTime: PT }], taxYear: '2026' });
    expect(pt.enhanced!.relief - pt.current.relief).toBe(65);
  });

  it('the student contribution alone gives relief in 2026 only if the Bill passes', () => {
    const r = calculateTuitionFeesRelief({ courses: [{ fees: 3_000, partTime: FT }], taxYear: '2026' });
    expect(r.current.relief).toBe(0);
    expect(r.enhanced).toEqual({ disregard: 2_350, reliefBase: 650, relief: 130 });
  });

  it('a course with no fees does not make the claim full-time; blank, negative and non-numeric fees count as nil', () => {
    const r = calculateTuitionFeesRelief({
      courses: [
        { fees: 0, partTime: FT },
        { fees: 4_000, partTime: PT },
        { fees: Number.NaN, partTime: FT },
        { fees: -500, partTime: FT },
      ],
      taxYear: '2025-or-earlier',
    });
    expect(r.fullTimeDisregard).toBe(false);
    expect(r.totalQualifying).toBe(4_000);
    expect(r.current).toEqual({ disregard: 1_500, reliefBase: 2_500, relief: 500 });
  });

  it('no courses gives nil relief and does not go negative', () => {
    const r = calculateTuitionFeesRelief({ courses: [], taxYear: '2026' });
    expect(r.totalQualifying).toBe(0);
    expect(r.current.relief).toBe(0);
    expect(r.enhanced!.relief).toBe(0);
  });

  it('applies the €7,000 cap per course, not on the total, and rounds to cents', () => {
    const r = calculateTuitionFeesRelief({
      courses: [
        { fees: 7_000.01, partTime: FT },
        { fees: 6_999.99, partTime: FT },
      ],
      taxYear: '2025-or-earlier',
    });
    expect(r.totalQualifying).toBe(13_999.99);
    expect(r.overCap).toBe(0.01);
    expect(r.current.relief).toBe(2_200);
  });
});

describe('tuition fees relief: page wiring', () => {
  it('is in the sitemap, phone menu, footer and related calculators', () => {
    expect(read('app/sitemap.ts')).toContain("'/tuition-fees-relief'");
    expect(read('components/NavBar.tsx')).toContain("href: '/tuition-fees-relief'");
    expect(read('app/layout.tsx')).toContain('href="/tuition-fees-relief"');
    expect(read('components/RelatedCalculators.tsx')).toContain("href: '/tuition-fees-relief'");
  });

  it('has canonical metadata, a live results region and Revenue sources, with no accountant wording', () => {
    const page = read('app/tuition-fees-relief/page.tsx');
    expect(page).toContain("path: '/tuition-fees-relief'");
    const client = read('app/tuition-fees-relief/TuitionFeesReliefClient.tsx');
    expect(client).toContain('aria-live="polite"');
    expect(client).toContain('revenue.ie');
    expect(client).toContain('not law yet');
    expect(`${page}${client}${read('lib/tuitionFeesRelief.ts')}`).not.toMatch(/ACCA|accountant/i);
  });
});
