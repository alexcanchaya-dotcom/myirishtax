/**
 * Which CGT payment date to put in front of a reader on a given day, using Irish calendar days.
 *
 * Revenue ("When and how do you pay and file CGT?"): disposals from 1 January to 30 November are paid by
 * 15 December of the same year; disposals from 1 to 31 December are paid by 31 January of the following year.
 * https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx
 *
 * Through the year (Irish day, both ends included):
 *   1 Jan to 31 Jan   'january'        December disposals of last year are due 31 January (this year)
 *   1 Feb to 15 Dec   'before-dec-15'  1 Jan to 30 Nov disposals due 15 December; December disposals due 31 January next year
 *   16 Dec to 31 Dec  'after-dec-15'   15 December has passed; December disposals due 31 January next year
 * and from 1 February the cycle starts again for the new year. Pure: nothing here reads the clock unless you
 * pass nothing and ask for now yourself.
 */
import { cgtPaymentDueDate, formatIrishDate, irishDisposalDay } from '../taxEngine/cgtRate';

export type CgtFunnelPhase = 'january' | 'before-dec-15' | 'after-dec-15';

export interface CgtDeadline {
  /** Payment due date, YYYY-MM-DD. */
  dueDate: string;
  /** For example "15 December 2026". */
  label: string;
  /** Which disposals it covers, for example "1 January to 30 November 2026" or "December 2026". */
  disposals: string;
}

export interface CgtFunnel {
  phase: CgtFunnelPhase;
  /** The Irish calendar day this was worked out for, YYYY-MM-DD. */
  irishDay: string;
  /** Deadlines to show, the one that matters most first. */
  deadlines: CgtDeadline[];
}

function deadline(dueFrom: string, disposals: string): CgtDeadline {
  const due = cgtPaymentDueDate(dueFrom)!.dueDate;
  return { dueDate: due, label: formatIrishDate(due), disposals };
}

const janToNov = (year: number) => deadline(year + '-06-01', '1 January to 30 November ' + year);
const december = (year: number) => deadline(year + '-12-01', 'December ' + year);

/** The funnel for an Irish day, a Date or a timestamp; null if it is not a real date. */
export function cgtFunnelFor(now: Date | string | number): CgtFunnel | null {
  let day: string | null;
  if (now instanceof Date || typeof now === 'number') {
    const d = new Date(now);
    day = Number.isNaN(d.getTime()) ? null : irishDisposalDay(d.toISOString());
  } else {
    day = irishDisposalDay(now);
  }
  if (day === null || cgtPaymentDueDate(day) === null) return null;

  const year = Number(day.slice(0, 4));
  const monthDay = day.slice(5);

  if (monthDay <= '01-31') {
    return { phase: 'january', irishDay: day, deadlines: [december(year - 1)] };
  }
  if (monthDay <= '12-15') {
    return { phase: 'before-dec-15', irishDay: day, deadlines: [janToNov(year), december(year)] };
  }
  return { phase: 'after-dec-15', irishDay: day, deadlines: [december(year)] };
}

/** One plain sentence (or two) about what is due when. No countdowns or pressure. */
export function cgtFunnelCopy(funnel: CgtFunnel): string {
  const [first, second] = funnel.deadlines;
  switch (funnel.phase) {
    case 'january':
      return 'CGT on disposals in ' + first.disposals + ' is due by ' + first.label + '.';
    case 'before-dec-15':
      return (
        'CGT on disposals from ' + first.disposals + ' is due by ' + first.label + '. ' +
        'CGT on disposals in ' + second.disposals + ' is due by ' + second.label + '.'
      );
    case 'after-dec-15': {
      const passed = formatIrishDate(funnel.irishDay.slice(0, 4) + '-12-15');
      return (
        'The ' + passed + ' payment date has passed. ' +
        'CGT on disposals in ' + first.disposals + ' is due by ' + first.label + '.'
      );
    }
  }
}
