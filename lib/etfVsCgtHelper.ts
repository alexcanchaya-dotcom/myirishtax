/**
 * ETF exit tax vs direct shares CGT: side-by-side estimate for one realised gain in 2026.
 *
 * Uses only rules already on this site:
 * - Exit tax 38% from 1 January 2026, no personal exemption, deemed disposal every 8 years (lib/exitTax.ts).
 * - CGT 33% for disposals to 6 Oct 2026, 31% from 7 Oct 2026 (enacted by the Finance (No. 2) Act 2026; was provisional until the Bill was
 *   enacted), €1,270 personal exemption, allowable losses set against gains before the exemption
 *   (lib/taxEngine/cgtRate.ts, lib/capitalGainsTax.ts).
 * - Payment: Jan to Nov disposals by 15 Dec 2026; December disposals by 31 Jan 2027, a Sunday, so aim for
 *   Friday 29 January 2027 (lib/cgtDecemberArticle.ts).
 * CGT losses are only used against the CGT side here; they never reduce the exit tax figure.
 */
import { EXIT_TAX, exitTaxOn } from '@/lib/exitTax';
import { CGT_ANNUAL_EXEMPTION } from '@/lib/capitalGainsTax';
import {
  CGT_RATE_BEFORE_7_OCT_2026,
  CGT_RATE_FROM_7_OCT_2026
} from '@/lib/taxEngine/cgtRate';

export type EtfCgtPeriod = 'jan-oct6' | 'oct7-nov' | 'december';

export const ETF_CGT_PERIODS: { value: EtfCgtPeriod; label: string }[] = [
  { value: 'jan-oct6', label: '1 Jan – 6 Oct 2026 (33% CGT)' },
  { value: 'oct7-nov', label: '7 Oct – 30 Nov 2026 (31% CGT)' },
  {
    value: 'december',
    label: 'December 2026 (31% CGT — due 31 Jan 2027)'
  }
];

export type EtfCgtInput = {
  gain: number;
  losses: number;
  period: EtfCgtPeriod;
  includeExemption: boolean;
};

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function cgtRateForPeriod(p: EtfCgtPeriod): number {
  return p === 'jan-oct6'
    ? CGT_RATE_BEFORE_7_OCT_2026
    : CGT_RATE_FROM_7_OCT_2026;
}

export function paymentNote(p: EtfCgtPeriod): string {
  return p === 'december'
    ? 'December 2026 disposals: pay by 31 January 2027 (Revenue). That date is a Sunday, so aim to pay by Friday 29 January 2027.'
    : 'Disposals from 1 January to 30 November 2026 were due by 15 December 2026. That date has passed. Pay as soon as possible; Revenue charges interest on late payment.';
}

export function compareEtfVsCgt(input: EtfCgtInput) {
  const gain = round2(clean(input.gain));
  const losses = round2(clean(input.losses));
  const etfRate = EXIT_TAX.current.rate;
  const etfTax = round2(exitTaxOn(gain, etfRate));
  const cgtRate = cgtRateForPeriod(input.period);
  const lossesUsed = Math.min(gain, losses);
  const afterLosses = round2(gain - lossesUsed);
  const exemptionUsed = input.includeExemption
    ? Math.min(afterLosses, CGT_ANNUAL_EXEMPTION)
    : 0;
  const taxable = round2(afterLosses - exemptionUsed);
  const cgtTax = round2(taxable * cgtRate);
  const eff = (t: number) => (gain > 0 ? t / gain : 0);
  return {
    gain,
    etf: {
      rate: etfRate,
      exemption: 0,
      lossesUsed: 0,
      tax: etfTax,
      effectiveRate: eff(etfTax),
      net: round2(gain - etfTax)
    },
    cgt: {
      rate: cgtRate,
      provisional: false, // 31% enacted by the Finance (No. 2) Act 2026
      lossesUsed,
      lossesLeft: round2(losses - lossesUsed),
      exemption: exemptionUsed,
      taxable,
      tax: cgtTax,
      effectiveRate: eff(cgtTax),
      net: round2(gain - cgtTax)
    },
    difference: round2(etfTax - cgtTax),
    paymentNote: paymentNote(input.period),
    deemedDisposalYears: EXIT_TAX.deemedDisposalYears
  };
}
