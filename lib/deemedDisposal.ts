/**
 * Deemed disposal (8-year rule) projection for exit-tax funds and ETFs, at the current enacted rate only (38%,
 * Finance Act 2025; Revenue eBrief 016/26). The proposed 35% (Finance (No. 2) Bill 2026) is not used: not law yet.
 * Assumptions the visitor controls: amount invested, yearly growth, years held. Tax due on each 8th anniversary is
 * assumed paid from other money (units are not sold).
 *
 * Revenue rules used (checked 9 Dec 2026):
 * - Tax and Duty Manual Part 27-01A-02, paragraph 4.4 and Appendix I(b) note D: on the ending of an 8-year period the
 *   gain is the value of the units less their cost; the units are not sold, so the cost carried forward is unchanged.
 * - Revenue Notes for Guidance, TCA Part 27, s.739D(2A): where a later chargeable event (a sale, or the next 8-year
 *   event) happens, the previous 8-year event is disregarded in calculating the gain. So every later gain runs from
 *   the original cost, not from the value at the last deemed disposal.
 * - TDM 27-01A-02 paragraph 4.4.5 and NFG s.739E(1A): exit tax already paid on an 8-year event is set off against the
 *   tax on the later event, and any overpayment is repaid.
 * - TDM Part 27-04-01 paragraph 4.1.6 (s.747E(3)): a loss gets no CGT or other loss relief, so a fall in value is a
 *   gain of nil, never a negative amount to set against other gains.
 */
import { EXIT_TAX } from './exitTax';

export const DEEMED_DISPOSAL_RATE = EXIT_TAX.current.rate;
export const DEEMED_DISPOSAL_YEARS = EXIT_TAX.deemedDisposalYears;

export type DeemedEvent = {
  year: number;
  value: number;
  /** Gain since you bought (value less the original cost, never below nil). Earlier 8-year events are disregarded. */
  gain: number;
  /** Tax on that gain at the exit tax rate, before any credit for tax paid on earlier 8-year events. */
  taxBeforeCredit: number;
  /** Tax paid on earlier 8-year events, set off against this one. */
  credit: number;
  /** Tax payable on this event after the credit. Negative means an overpayment that is repaid. */
  tax: number;
};
export type DeemedDisposalResult = {
  rate: number;
  events: DeemedEvent[];
  deemedTaxPaid: number;
  finalValue: number;
  totalGain: number;
  taxOnSale: number;
  /** Tax due at sale after the credit for deemed-disposal tax (0 if the credit covers it). */
  taxDueAtSale: number;
  /** Credit above the sale tax: may be claimed back from Revenue. */
  possibleRefund: number;
  totalTax: number;
  afterTax: number;
};

const clean = (n: number) => (Number.isFinite(n) ? n : 0);

/**
 * The tax at each 8-year event for a given path of values. Every gain runs from the original cost (earlier 8-year
 * events are disregarded), tax already paid is set off, and a negative `tax` is an overpayment that is repaid.
 */
export function deemedEventsFromValues(cost: number, points: { year: number; value: number }[], rate: number = DEEMED_DISPOSAL_RATE): DeemedEvent[] {
  const events: DeemedEvent[] = [];
  let paidSoFar = 0; // exit tax paid on earlier 8-year events, net of any repayment
  for (const p of points) {
    const gain = Math.max(0, clean(p.value) - cost);
    const taxBeforeCredit = gain * rate;
    events.push({ year: p.year, value: p.value, gain, taxBeforeCredit, credit: paidSoFar, tax: taxBeforeCredit - paidSoFar });
    paidSoFar = taxBeforeCredit;
  }
  return events;
}

export function projectDeemedDisposal(invested: number, growthPct: number, years: number, rate: number = DEEMED_DISPOSAL_RATE): DeemedDisposalResult {
  const start = Math.max(0, clean(invested));
  const g = clean(growthPct) / 100;
  const n = Math.max(0, Math.min(60, Math.floor(clean(years))));
  const valueAt = (y: number) => start * Math.pow(1 + g, y);
  const events = deemedEventsFromValues(
    start,
    Array.from({ length: Math.max(0, Math.ceil(n / DEEMED_DISPOSAL_YEARS) - 1) }, (_, i) => {
      const y = (i + 1) * DEEMED_DISPOSAL_YEARS;
      return { year: y, value: valueAt(y) };
    }),
    rate,
  );
  const deemedTaxPaid = events.length ? events[events.length - 1].taxBeforeCredit : 0;
  const finalValue = valueAt(n);
  const totalGain = Math.max(0, finalValue - start);
  const taxOnSale = totalGain * rate;
  const taxDueAtSale = Math.max(0, taxOnSale - deemedTaxPaid);
  const possibleRefund = Math.max(0, deemedTaxPaid - taxOnSale);
  const totalTax = deemedTaxPaid + taxDueAtSale - possibleRefund;
  return { rate, events, deemedTaxPaid, finalValue, totalGain, taxOnSale, taxDueAtSale, possibleRefund, totalTax, afterTax: finalValue - totalTax };
}
