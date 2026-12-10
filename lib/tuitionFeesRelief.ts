/**
 * Tuition fees tax relief for third level education (s.473A TCA 1997).
 *
 * Sources (Revenue, published 19 November 2026):
 * - "Tuition fees paid for third level education":
 *   https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/education/tuition-fees-paid-for-third-level-education/index.aspx
 * - "How do you calculate the relief?":
 *   https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/education/tuition-fees-paid-for-third-level-education/how-do-you-calculate-the-relief.aspx
 *   Relief is at the standard rate, 20%, on qualifying fees after one disregard. Qualifying fees are tuition fees
 *   including the student contribution, capped at €7,000 per person per course per academic year. Administration
 *   fees, student levy, sports centre charge and USI levy do not qualify. Only one disregard is taken from a claim,
 *   however many students or courses it covers: €3,000 if any course is full-time, otherwise €1,500 (part-time).
 *   Revenue examples 1 to 5 are reproduced in tests/unit/tuitionFeesRelief.test.ts.
 * - Budget 2027 / Finance (No. 2) Bill 2026 (Department of Finance press release, 20 November 2026): for tax year
 *   2026 the disregard falls to €2,350 (full-time) and €1,175 (part-time). Revenue says this takes effect when the
 *   Finance Act 2026 is enacted and is claimed on the 2026 Income Tax return. The Bill is not law yet, so the
 *   calculator shows the figure in force today and, for 2026, the figure if the Bill passes as published.
 *
 * Not covered: whether the course and college are approved, who may claim (you must have paid the fees), fees
 * paid in instalments across tax years, fees paid by grant, scholarship or employer, and the fact that the relief
 * is a tax credit that cannot exceed the Income Tax you actually paid.
 */

export const TUITION_RELIEF_RATE = 0.2;
export const TUITION_MAX_QUALIFYING_PER_COURSE = 7_000;

/** In force today, and for tax years up to 2025. */
export const DISREGARD_CURRENT = { fullTime: 3_000, partTime: 1_500 } as const;
/** Tax year 2026, once the Finance Act 2026 is enacted. Provisional. */
export const DISREGARD_2026_ENHANCED = { fullTime: 2_350, partTime: 1_175 } as const;

export type TuitionTaxYear = '2026' | '2025-or-earlier';

export type TuitionCourse = {
  /** Tuition fees plus student contribution actually paid by the claimant. Leave out levies and admin fees. */
  fees: number;
  partTime: boolean;
};

export type TuitionReliefInput = {
  courses: TuitionCourse[];
  taxYear: TuitionTaxYear;
};

export type ReliefScenario = {
  disregard: number;
  /** Qualifying fees after the disregard, never below nil. */
  reliefBase: number;
  relief: number;
};

export type TuitionReliefResult = {
  /** Qualifying fee for each input course, after the €7,000 cap, in input order. */
  qualifyingPerCourse: number[];
  /** Fees over the €7,000 course cap, summed (no relief on these). */
  overCap: number;
  totalQualifying: number;
  /** True if any course with fees is full-time (then the full-time disregard applies to the whole claim). */
  fullTimeDisregard: boolean;
  /** Result with the disregard in force today. */
  current: ReliefScenario;
  /** Only for tax year 2026: the result if the Finance Act 2026 is enacted as published. Otherwise null. */
  enhanced: ReliefScenario | null;
};

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function scenario(total: number, disregard: number): ReliefScenario {
  const reliefBase = round2(Math.max(0, total - disregard));
  return { disregard, reliefBase, relief: round2(reliefBase * TUITION_RELIEF_RATE) };
}

export function calculateTuitionFeesRelief(input: TuitionReliefInput): TuitionReliefResult {
  const courses = input.courses.map((c) => ({ fees: clean(c.fees), partTime: c.partTime }));
  const qualifyingPerCourse = courses.map((c) => Math.min(c.fees, TUITION_MAX_QUALIFYING_PER_COURSE));
  const overCap = round2(courses.reduce((s, c, i) => s + (c.fees - qualifyingPerCourse[i]), 0));
  const totalQualifying = round2(qualifyingPerCourse.reduce((s, q) => s + q, 0));
  // Revenue: a mix of full-time and part-time courses in the same year uses the full-time disregard.
  const claimed = courses.filter((c) => c.fees > 0);
  const fullTimeDisregard = claimed.length === 0 ? true : claimed.some((c) => !c.partTime);
  const pick = (d: { fullTime: number; partTime: number }) => (fullTimeDisregard ? d.fullTime : d.partTime);
  return {
    qualifyingPerCourse,
    overCap,
    totalQualifying,
    fullTimeDisregard,
    current: scenario(totalQualifying, pick(DISREGARD_CURRENT)),
    enhanced: input.taxYear === '2026' ? scenario(totalQualifying, pick(DISREGARD_2026_ENHANCED)) : null,
  };
}
