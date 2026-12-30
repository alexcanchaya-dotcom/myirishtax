// New version: which rent tax credit years are still claimable around the 2022 deadline.
// Revenue: "Income Tax Return submissions must be made within four years after the end of the tax year
// to which the return relates." So a 2022 claim can be made up to and including 31 December 2026.

/** Last Irish calendar day on which a 2022 claim can be made. */
export const LAST_DAY_FOR_2022_CLAIM = '2026-12-31';

/** Irish calendar day (YYYY-MM-DD) for an instant, in Europe/Dublin, whatever the server or browser time zone. */
export function irishCalendarDay(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Dublin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * Whether 2022 can still be claimed on an Irish day (YYYY-MM-DD).
 * null means the day is not known yet (server render and first paint), so callers show wording
 * that is true both before and after the deadline.
 */
export function canClaim2022On(irishDay: string | null): boolean | null {
  if (irishDay === null) return null;
  return irishDay <= LAST_DAY_FOR_2022_CLAIM;
}

/**
 * Years in the "Unclaimed credits across all years" total: the four past years still within the
 * four-year window, plus the current year. 2022–2026 through 31 December 2026; 2023–2027 from
 * 1 January 2027. Before the day is known, callers show both totals.
 */
export function unclaimedTotalYears(claim2022Open: boolean | null): number[] {
  return claim2022Open === false ? [2023, 2024, 2025, 2026, 2027] : [2022, 2023, 2024, 2025, 2026];
}

/** Years shown in the breakdown: the total's years, plus 2022 for reference once it can no longer be claimed. */
export function unclaimedBreakdownYears(claim2022Open: boolean | null): number[] {
  return claim2022Open === true ? [2022, 2023, 2024, 2025, 2026] : [2022, 2023, 2024, 2025, 2026, 2027];
}
