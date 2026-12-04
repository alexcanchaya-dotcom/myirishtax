/**
 * Deemed disposal (8-year rule) projection for exit-tax funds and ETFs, at the current enacted rate only (38%,
 * Finance Act 2025; Revenue eBrief 016/26). The proposed 35% (Finance (No. 2) Bill 2026) is not used: not law yet.
 * Assumptions the visitor controls: amount invested, yearly growth, years held. Tax due on each 8th anniversary is
 * assumed paid from other money (units are not sold). Tax paid on deemed disposals is credited against tax on the
 * final sale; if the credit is larger, the difference is shown as a possible refund claim (Revenue).
 */
import { EXIT_TAX } from './exitTax';

export const DEEMED_DISPOSAL_RATE = EXIT_TAX.current.rate;
export const DEEMED_DISPOSAL_YEARS = EXIT_TAX.deemedDisposalYears;

export type DeemedEvent = { year: number; value: number; gain: number; tax: number };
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

export function projectDeemedDisposal(invested: number, growthPct: number, years: number, rate = DEEMED_DISPOSAL_RATE): DeemedDisposalResult {
  const start = Math.max(0, clean(invested));
  const g = clean(growthPct) / 100;
  const n = Math.max(0, Math.min(60, Math.floor(clean(years))));
  const valueAt = (y: number) => start * Math.pow(1 + g, y);
  const events: DeemedEvent[] = [];
  let base = start;
  for (let y = DEEMED_DISPOSAL_YEARS; y < n; y += DEEMED_DISPOSAL_YEARS) {
    const value = valueAt(y);
    const gain = Math.max(0, value - base);
    events.push({ year: y, value, gain, tax: gain * rate });
    base = value;
  }
  const deemedTaxPaid = events.reduce((s, e) => s + e.tax, 0);
  const finalValue = valueAt(n);
  const totalGain = Math.max(0, finalValue - start);
  const taxOnSale = totalGain * rate;
  const taxDueAtSale = Math.max(0, taxOnSale - deemedTaxPaid);
  const possibleRefund = Math.max(0, deemedTaxPaid - taxOnSale);
  const totalTax = deemedTaxPaid + taxDueAtSale - possibleRefund;
  return { rate, events, deemedTaxPaid, finalValue, totalGain, taxOnSale, taxDueAtSale, possibleRefund, totalTax, afterTax: finalValue - totalTax };
}
