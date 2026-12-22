/**
 * CGT loss offset and carry-forward helper (Ireland, 2026 tax year).
 *
 * Uses the same order as calculateCgt in lib/capitalGainsTax.ts, which follows Revenue's Tax and Duty Manual
 * Part 19-02-05 paragraph 5.5: the year's chargeable gains, less the year's allowable losses, less unrelieved
 * losses brought forward from earlier years, then the €1,270 personal exemption. Brought-forward losses are used
 * only as far as needed to cover the remaining gains, so they cannot be held back to save the exemption.
 * Unused losses carry forward to later years; the unused exemption does not.
 * https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/if-you-make-a-loss.aspx
 */
import {
  CGT_ANNUAL_EXEMPTION,
  calculateCgt,
  cgtPaymentDeadline,
  cgtReturnDeadline
} from '@/lib/capitalGainsTax';

export type LossPeriod = 'jan-oct6' | 'oct7-nov' | 'december';

export const LOSS_PERIODS: {
  id: LossPeriod;
  label: string;
  sampleDay: string;
}[] = [
  {
    id: 'jan-oct6',
    label: '1 Jan – 6 Oct 2026 (33%)',
    sampleDay: '2026-06-01'
  },
  {
    id: 'oct7-nov',
    label: '7 Oct – 30 Nov 2026 (31%, provisional)',
    sampleDay: '2026-11-01'
  },
  {
    id: 'december',
    label: 'December 2026 (31%, provisional) – due 31 Jan 2027',
    sampleDay: '2026-12-15'
  }
];

export type LossInput = {
  gains: number;
  currentLosses: number;
  broughtForward: number;
  period: LossPeriod;
};

export type LossResult = {
  rate: number;
  provisional: boolean;
  gains: number;
  currentLossesUsed: number;
  afterCurrentLosses: number;
  broughtForwardUsed: number;
  afterBroughtForward: number;
  exemptionUsed: number;
  exemptionUnused: number;
  taxableGain: number;
  cgtDue: number;
  currentLossesCarriedForward: number;
  broughtForwardCarriedForward: number;
  totalCarriedForward: number;
  paymentDeadline: string;
  returnDeadline: string;
};

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function calculateLossCarryForward(input: LossInput): LossResult {
  const period =
    LOSS_PERIODS.find((p) => p.id === input.period) ?? LOSS_PERIODS[2];
  const gains = clean(input.gains);
  const currentLosses = clean(input.currentLosses);
  const bf = clean(input.broughtForward);
  const r = calculateCgt({
    disposalDate: period.sampleDay,
    proceeds: 0,
    acquisitionCost: 0,
    enhancementExpenditure: 0,
    acquisitionCosts: 0,
    disposalCosts: 0,
    otherGains: gains,
    otherLosses: currentLosses,
    lossesBroughtForward: bf
  });
  if (!r.supported) throw new Error('unsupported period');
  const currentLossesUsed = round2(Math.min(gains, currentLosses));
  const currentLossesCarriedForward = round2(currentLosses - currentLossesUsed);
  const broughtForwardCarriedForward = round2(bf - r.broughtForwardUsed);
  return {
    rate: r.rate,
    provisional: r.provisional,
    gains,
    currentLossesUsed,
    afterCurrentLosses: r.afterCurrentYearLosses,
    broughtForwardUsed: r.broughtForwardUsed,
    afterBroughtForward: r.afterBroughtForward,
    exemptionUsed: r.exemptionUsed,
    exemptionUnused: round2(CGT_ANNUAL_EXEMPTION - r.exemptionUsed),
    taxableGain: r.taxableGain,
    cgtDue: r.cgtDue,
    currentLossesCarriedForward,
    broughtForwardCarriedForward,
    totalCarriedForward: r.lossesCarriedForward,
    paymentDeadline: cgtPaymentDeadline(period.sampleDay),
    returnDeadline: cgtReturnDeadline(period.sampleDay)
  };
}

export const LOSS_REMINDERS = [
  'Losses generally cannot be carried back to an earlier tax year (the year of death is an exception).',
  'Report your gains and losses on your 2026 return (Form CG1 or Form 11) by 31 October 2027 so the loss is on record to carry forward.',
  'A loss on an Irish or EU fund taxed under exit tax is not an allowable CGT loss, so it cannot reduce CGT gains.',
  'The unused part of the €1,270 exemption is lost; it does not carry forward and cannot be passed to a spouse.',
  'Estimate only, not tax advice.'
];
