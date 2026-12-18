import { CGT_33_PERCENT_FROM, CGT_ANNUAL_EXEMPTION, type CgtResult } from '@/lib/capitalGainsTax';
import { janNovPaymentPassed } from '@/lib/cgtDeadlinePhase';

/** Default disposal date on /capital-gains-tax-calculator (Revenue Example 1 moved to 2026). */
export const DEFAULT_DISPOSAL_DATE = '2026-11-20';
/** Query-param preset value for December 2026 disposals (due 31 January 2027). */
export const DECEMBER_2026_PERIOD = 'december-2026';
/** Fallback date inside December 2026 when today is outside December 2026. */
export const DECEMBER_2026_FALLBACK_DATE = '2026-12-15';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const isValidSupportedDate = (raw: string): boolean => {
  if (!ISO_DAY.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return false;
  }
  return raw >= CGT_33_PERCENT_FROM && raw <= '2099-12-31';
};

export const formatIrishLongDate = (d: string): string =>
  `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

const formatEuro = (n: number): string =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** True when a YYYY-MM-DD disposal date falls in December 2026. */
export function isDecember2026Date(day: string): boolean {
  return isValidSupportedDate(day) && day >= '2026-12-01' && day <= '2026-12-31';
}

/**
 * Returns today's date when today is in December 2026, otherwise 15 December 2026.
 * Keeps the quick-fill button and ?period=december-2026 link anchored inside the December 2026 window.
 */
export function defaultDecember2026Date(today: string): string {
  return isDecember2026Date(today) ? today : DECEMBER_2026_FALLBACK_DATE;
}

/**
 * Resolves an optional CGT calculator query string (?period=december-2026, ?disposal=december,
 * or ?date=YYYY-MM-DD) into a starting disposal date. Invalid or missing values keep the default.
 */
export function resolveInitialDisposalDate(
  search: string,
  today: string,
): { disposalDate: string; presetApplied: boolean } {
  const params = new URLSearchParams(search);
  const explicitDate = params.get('date')?.trim();
  if (explicitDate && isValidSupportedDate(explicitDate)) {
    return { disposalDate: explicitDate, presetApplied: true };
  }

  const period = params.get('period')?.trim().toLowerCase();
  const disposal = params.get('disposal')?.trim().toLowerCase();
  if (
    period === DECEMBER_2026_PERIOD ||
    period === 'december' ||
    disposal === DECEMBER_2026_PERIOD ||
    disposal === 'december'
  ) {
    return { disposalDate: defaultDecember2026Date(today), presetApplied: true };
  }

  return { disposalDate: DEFAULT_DISPOSAL_DATE, presetApplied: false };
}

export type SupportedCgtResult = Extract<CgtResult, { supported: true }>;

/**
 * Plain-text Revenue CGT payment summary for copying into notes or checking figures before paying in ROS / myAccount.
 * Contains only calculation outputs and Revenue dates — no personal data and no tax advice.
 */
export function formatCgtPaymentSummary({
  disposalDate,
  today,
  result,
}: {
  disposalDate: string;
  today: string;
  result: SupportedCgtResult;
}): string {
  const year = disposalDate.slice(0, 4);
  const isDecember = disposalDate.slice(5, 7) === '12';
  const windowLabel = isDecember
    ? `Later period (1 December to 31 December ${year})`
    : `Initial period (1 January to 30 November ${year})`;

  const passed = janNovPaymentPassed(disposalDate, today);
  let paymentLine: string;
  if (result.paymentDeadline === '2027-01-31') {
    paymentLine =
      'Payment deadline: 31 January 2027 (Sunday — aim to pay by Friday 29 January 2027 via ROS or myAccount)';
  } else if (passed) {
    paymentLine = `Payment deadline: ${formatIrishLongDate(result.paymentDeadline)} (passed — pay as soon as possible via ROS or myAccount; Revenue notes late payment incurs interest)`;
  } else {
    paymentLine = `Payment deadline: ${formatIrishLongDate(result.paymentDeadline)} (pay via ROS or myAccount)`;
  }

  const lines = [
    'Irish CGT Payment Summary (MyIrishTax estimate — general information, not tax advice)',
    `Tax year: ${year}`,
    `Disposal date: ${formatIrishLongDate(disposalDate)}`,
    `Disposal window: ${windowLabel}`,
    `Chargeable gains for ${year}: ${formatEuro(result.aggregateGains)}`,
  ];

  if (result.currentYearLosses > 0) {
    lines.push(`Less allowable losses this year: ${formatEuro(result.currentYearLosses)}`);
  }
  if (result.broughtForwardUsed > 0) {
    lines.push(`Less losses brought forward: ${formatEuro(result.broughtForwardUsed)}`);
  }

  lines.push(
    `Less personal exemption: ${formatEuro(result.exemptionUsed)} (up to ${formatEuro(CGT_ANNUAL_EXEMPTION)})`,
    `Taxable gain: ${formatEuro(result.taxableGain)}`,
    `CGT rate: ${Math.round(result.rate * 100)}%${result.provisional ? ' (provisional)' : ''}`,
    `Estimated CGT due: ${formatEuro(result.cgtDue)}`,
  );

  if (result.provisional && result.cgtDueAt33 !== null) {
    lines.push(
      `Note (33% comparison): ${formatEuro(result.cgtDueAt33)} if Finance (No. 2) Bill 2026 is not enacted`,
    );
  }
  if (result.lossesCarriedForward > 0) {
    lines.push(`Losses to carry forward: ${formatEuro(result.lossesCarriedForward)}`);
  }

  lines.push(
    paymentLine,
    `CGT return (CG1 / Form 11) deadline: ${formatIrishLongDate(result.returnDeadline)} (file even if no tax is due)`,
    'Source: Revenue.ie (revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx)',
  );

  return lines.join('\n');
}
