/**
 * December 2026 CGT split-year (33% vs 31%) and 31 January 2027 payment helper.
 *
 * Uses existing repository constants and Revenue rules:
 * - Single €1,270 annual personal exemption per individual across the full 2026 tax year
 *   (cannot be transferred between spouses or civil partners).
 * - Standard CGT rate is 33% for disposals up to 6 October 2026 and 31% (set by Financial Resolution No. 3 and
 *   enacted by the Finance (No. 2) Act 2026, signed 22 Dec 2026) from 7 October 2026.
 * - Disposals 1 Jan – 30 Nov 2026 were due by 15 December 2026 (passed; pay as soon as possible).
 * - Disposals 1 Dec – 31 Dec 2026 are due by 31 January 2027 (a Sunday; aim for Friday 29 January 2027 —
 *   our suggestion, not a Revenue rule).
 * - File the 2026 CGT return (Form CG1 or Form 11) by 31 October 2027, even if no tax is due.
 *
 * Estimate only, not tax advice.
 */
import { CGT_ANNUAL_EXEMPTION } from '@/lib/capitalGainsTax';
import {
  CGT_RATE_BEFORE_7_OCT_2026,
  CGT_RATE_FROM_7_OCT_2026
} from '@/lib/taxEngine/cgtRate';

export const DECEMBER_PAYMENT_DUE_DATE = '2027-01-31';
export const SUGGESTED_PAY_BY_DATE = '2027-01-29';
export const RETURN_DUE_DATE_2026 = '2027-10-31';

export interface DecemberSplitInput {
  /** Net chargeable gains in 1 Jan – 30 Nov 2026 (€), after allowable losses. */
  janNovNetGains: number;
  /** Net chargeable gains in 1 Dec – 31 Dec 2026 (€), after allowable losses. */
  decemberNetGains: number;
  /** Optional override when the €1,270 annual exemption was already used against earlier 2026 gains. */
  exemptionAlreadyUsed?: boolean;
}

export interface DecemberSplitResult {
  janNovNetGains: number;
  decemberNetGains: number;
  exemptionUsedEarlier: number;
  exemptionRemainingForDecember: number;
  exemptionUsedDecember: number;
  exemptionUnusedTotal: number;
  decemberTaxableGain: number;
  provisionalRate: number;
  fallbackRate: number;
  cgtDueAt31: number;
  cgtDueAt33: number;
  rateDifference: number;
  hasEarlierPeriodGains: boolean;
  decemberPaymentDueDate: string;
  suggestedPayByDate: string;
  returnDueDate: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
}

export const DECEMBER_PAYMENT_CHECKLIST: readonly ChecklistItem[] = [
  {
    id: 'taxhead',
    label:
      'Confirm your CGT taxhead is registered on Revenue myAccount or ROS.'
  },
  {
    id: 'exemption',
    label:
      'Confirm whether your €1,270 annual exemption was already used on 1 Jan – 30 Nov 2026 disposals.'
  },
  {
    id: 'calculate',
    label:
      'Calculate your December 2026 net gain at the 31% rate (and compare with the 33% rate that applied up to 6 October 2026).'
  },
  {
    id: 'pay',
    label:
      'Schedule payment via myAccount or ROS before the weekend — aim for Friday 29 January 2027, since 31 January 2027 is a Sunday (our suggestion, not a Revenue rule).'
  },
  {
    id: 'record',
    label:
      'Save your payment confirmation and diary 31 October 2027 for your Form CG1 or Form 11 filing.'
  }
];

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function calculateDecemberSplit(
  input: DecemberSplitInput
): DecemberSplitResult {
  const janNovNetGains = round2(clean(input.janNovNetGains));
  const decemberNetGains = round2(clean(input.decemberNetGains));

  const exemptionUsedEarlier = input.exemptionAlreadyUsed
    ? CGT_ANNUAL_EXEMPTION
    : round2(Math.min(CGT_ANNUAL_EXEMPTION, janNovNetGains));

  const exemptionRemainingForDecember = round2(
    Math.max(0, CGT_ANNUAL_EXEMPTION - exemptionUsedEarlier)
  );

  const exemptionUsedDecember = round2(
    Math.min(exemptionRemainingForDecember, decemberNetGains)
  );

  const exemptionUnusedTotal = round2(
    Math.max(
      0,
      CGT_ANNUAL_EXEMPTION - exemptionUsedEarlier - exemptionUsedDecember
    )
  );

  const decemberTaxableGain = round2(
    Math.max(0, decemberNetGains - exemptionUsedDecember)
  );

  const cgtDueAt31 = round2(decemberTaxableGain * CGT_RATE_FROM_7_OCT_2026);
  const cgtDueAt33 = round2(decemberTaxableGain * CGT_RATE_BEFORE_7_OCT_2026);
  const rateDifference = round2(cgtDueAt33 - cgtDueAt31);

  return {
    janNovNetGains,
    decemberNetGains,
    exemptionUsedEarlier,
    exemptionRemainingForDecember,
    exemptionUsedDecember,
    exemptionUnusedTotal,
    decemberTaxableGain,
    provisionalRate: CGT_RATE_FROM_7_OCT_2026,
    fallbackRate: CGT_RATE_BEFORE_7_OCT_2026,
    cgtDueAt31,
    cgtDueAt33,
    rateDifference,
    hasEarlierPeriodGains: janNovNetGains > 0,
    decemberPaymentDueDate: DECEMBER_PAYMENT_DUE_DATE,
    suggestedPayByDate: SUGGESTED_PAY_BY_DATE,
    returnDueDate: RETURN_DUE_DATE_2026
  };
}
