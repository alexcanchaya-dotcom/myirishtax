/**
 * Which Irish CGT payment dates to put in front of a reader on a given Irish calendar day.
 *
 * Source: Revenue, "When and how do you pay and file CGT?" (published 27 October 2026)
 * https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx
 * - disposals 1 January to 30 November: pay by 15 December of the same year
 * - disposals 1 to 31 December: pay by 31 January of the next year
 * - the return is due by 31 October of the following year, even if no tax is due
 *
 * Phases (Irish day, both ends included):
 *   1 Jan to 31 Jan   'january'        last year's December disposals are due 31 January (this year)
 *   1 Feb to 15 Dec   'before-dec-15'  1 Jan to 30 Nov disposals due 15 December; December disposals due 31 January next year
 *   16 Dec to 31 Dec  'after-dec-15'   15 December has passed; December disposals due 31 January next year
 *
 * Pure: nothing here reads the clock unless you call irishToday().
 */
import { formatIrishDate, irishDisposalDay } from './taxEngine/cgtRate';

export type CgtPhase = 'january' | 'before-dec-15' | 'after-dec-15';

export interface CgtSchedule {
  phase: CgtPhase;
  /** The Irish calendar day this was worked out for, YYYY-MM-DD. */
  day: string;
  /** Calendar year the December disposals in question fall in. */
  decemberYear: number;
  /** Due date for December disposals, YYYY-MM-DD (31 January of the next year). */
  decemberDue: string;
  /** For example "31 January 2027". */
  decemberDueLabel: string;
  /** Due date for 1 Jan to 30 Nov disposals of the same year (15 December), or null in January. */
  janNovDue: string | null;
  janNovDueLabel: string | null;
  /** Calendar year for the 1 Jan to 30 Nov disposals, or null in January. */
  janNovYear: number | null;
  /** Weekday of the December due date, for example "Sunday". */
  decemberDueWeekday: string;
  /** True when the December due date falls on a Saturday or Sunday. */
  decemberDueOnWeekend: boolean;
  /** When the due date is a weekend, the Friday before it (YYYY-MM-DD) and its label; otherwise null. */
  fridayBefore: string | null;
  fridayBeforeLabel: string | null;
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

const utc = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const iso = (dt: Date) => dt.toISOString().slice(0, 10);

/** The Irish calendar day for an instant (defaults to now), as YYYY-MM-DD. */
export function irishToday(now: Date = new Date()): string {
  return irishDisposalDay(now.toISOString()) as string;
}

/** The schedule for an Irish day (YYYY-MM-DD), or null if it is not a real date. */
export function cgtSchedule(dayInput: string): CgtSchedule | null {
  const day = irishDisposalDay(dayInput);
  if (day === null) return null;
  const dt = utc(day);
  if (Number.isNaN(dt.getTime()) || iso(dt) !== day) return null;

  const year = Number(day.slice(0, 4));
  const md = day.slice(5);
  const phase: CgtPhase =
    md <= '01-31'
      ? 'january'
      : md <= '12-15'
        ? 'before-dec-15'
        : 'after-dec-15';

  const decemberYear = phase === 'january' ? year - 1 : year;
  const decemberDue = `${decemberYear + 1}-01-31`;
  const weekdayIndex = utc(decemberDue).getUTCDay();
  const onWeekend = weekdayIndex === 0 || weekdayIndex === 6;
  let fridayBefore: string | null = null;
  if (onWeekend) {
    const back = weekdayIndex === 0 ? 2 : 1;
    fridayBefore = iso(
      new Date(utc(decemberDue).getTime() - back * 86_400_000)
    );
  }
  const hasJanNov = phase !== 'january';
  return {
    phase,
    day,
    decemberYear,
    decemberDue,
    decemberDueLabel: formatIrishDate(decemberDue),
    janNovDue: hasJanNov ? `${year}-12-15` : null,
    janNovDueLabel: hasJanNov ? formatIrishDate(`${year}-12-15`) : null,
    janNovYear: hasJanNov ? year : null,
    decemberDueWeekday: WEEKDAYS[weekdayIndex],
    decemberDueOnWeekend: onWeekend,
    fridayBefore,
    fridayBeforeLabel: fridayBefore
      ? `${WEEKDAYS[5]} ${formatIrishDate(fridayBefore)}`
      : null
  };
}

/**
 * Plain wording about a weekend due date. It makes no claim about what Revenue does with a weekend date:
 * Revenue's page lists the date and does not say it moves, so readers are told to aim for the Friday before.
 */
export function weekendNote(s: CgtSchedule): string | null {
  if (!s.decemberDueOnWeekend || !s.fridayBeforeLabel) return null;
  return `${s.decemberDueLabel} is a ${s.decemberDueWeekday}. Revenue's page lists that date and does not say it moves, so do not count on it: aim to pay by ${s.fridayBeforeLabel} (our suggestion, not a Revenue rule).`;
}

/** Page title and meta description for the calculator page, by phase (title <= 60, description <= 155 characters). */
export function calculatorMeta(s: CgtSchedule): {
  title: string;
  description: string;
} {
  if (s.phase === 'before-dec-15') {
    return {
      title: `CGT Calculator Ireland ${s.janNovYear}: 31% Rate, Pay by 15 Dec/31 Jan`,
      description:
        'Estimate Irish capital gains tax: 31% rate from 7 Oct 2026 (provisional), €1,270 exemption, pay by 15 Dec or 31 Jan. Free. Estimate only, not tax advice.'
    };
  }
  return {
    title: `CGT Calculator Ireland: 31% Rate, Pay by 31 Jan ${s.decemberDue.slice(0, 4)}`,
    description: `Estimate Irish capital gains tax: 31% rate (provisional), €1,270 exemption. December ${s.decemberYear} disposals: pay by ${s.decemberDueLabel}. Free. Not tax advice.`
  };
}

/** Revenue, "When and how do you pay and file CGT?": "A late payment will incur an interest charge." */
export const REVENUE_WHEN_URL =
  'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx';

/** True from 16 December until 31 January: the 15 December payment date has passed and 31 January is next. */
export function leadsWithDecemberDeadline(s: CgtSchedule): boolean {
  return s.phase !== 'before-dec-15';
}

/**
 * How to word the 15 December payment date on a given day: plain before it, "(today)" on the day itself,
 * "(passed)" from 16 December.
 */
export function janNovDateStatus(
  s: CgtSchedule
): 'upcoming' | 'today' | 'passed' {
  if (s.phase !== 'before-dec-15') return 'passed';
  return s.janNovDue !== null && s.day === s.janNovDue ? 'today' : 'upcoming';
}

/** Home page link text for the CGT calculator, by phase. */
export function homeCgtLinkText(s: CgtSchedule): string {
  return leadsWithDecemberDeadline(s)
    ? `capital gains tax (December sales due ${s.decemberDueLabel})`
    : 'capital gains tax (due 15 December or 31 January)';
}

/**
 * True when a disposal from 1 January to 30 November has a 15 December payment date (of its own year)
 * that is already past on the Irish day `today` (both YYYY-MM-DD). December disposals are never
 * flagged here: their date is 31 January of the next year.
 */
export function janNovPaymentPassed(
  disposalDay: string,
  today: string
): boolean {
  const d = irishDisposalDay(disposalDay);
  const t = irishDisposalDay(today);
  if (d === null || t === null) return false;
  if (d.slice(5, 7) === '12') return false;
  return t > `${d.slice(0, 4)}-12-15`;
}
