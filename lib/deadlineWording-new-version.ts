// New version: date wording for deadlines. The deadline day itself is still due; only later Irish days are past.
import { cgtPaymentDueDatesForTaxYear, formatIrishDate } from './taxEngine/cgtRate';

export function irishDayNewVersion(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Dublin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return get('year') + '-' + get('month') + '-' + get('day');
}

export function preliminaryTaxLabels(dueDate: string, today: string) {
  const year = /(\d{4})$/.exec(dueDate)?.[1];
  const passed = Boolean(year && dueDate.startsWith('October 31,') && today > year + '-10-31');
  return passed
    ? { heading: 'Preliminary Tax', date: 'Was due: ' + dueDate }
    : { heading: 'Preliminary Tax Due', date: 'Due: ' + dueDate };
}

export function portfolioDeadlineText(taxYear: number, today: string): string {
  const due = cgtPaymentDueDatesForTaxYear(taxYear);
  const first = today > due.janToNov ? 'was due' : 'is due';
  const second = today > due.december ? 'was due' : 'is due';
  return (
    'CGT on disposals from 1 January to 30 November ' + taxYear + ' ' + first + ' by ' + formatIrishDate(due.janToNov) + '. ' +
    'CGT on December ' + taxYear + ' disposals ' + second + ' by ' + formatIrishDate(due.december) + '.'
  );
}

export function portfolioYears(currentYear: number, selectedYear: number): number[] {
  const last = Math.max(2027, currentYear, selectedYear);
  const years: number[] = [];
  for (let y = 2024; y <= last; y++) years.push(y);
  if (selectedYear < 2024) years.unshift(selectedYear);
  return years;
}

export function rentClaimDeadlineText(year: string, deadline: string, today: string): string {
  if (year === '2022' && today > '2026-12-31') return 'Deadline: ' + deadline + ' (passed)';
  return 'Deadline: ' + deadline;
}
