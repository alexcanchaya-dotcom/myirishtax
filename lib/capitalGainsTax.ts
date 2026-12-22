/**
 * Capital Gains Tax (CGT) estimate for an individual's disposal, Ireland.
 *
 * Sources (Revenue unless stated):
 * - How to calculate CGT (published 7 Oct 2026): chargeable gain = sale price (or market value) less cost and
 *   allowable expenses (enhancement expenditure, and costs such as solicitor and auctioneer fees on buying and
 *   selling); then the €1,270 personal exemption for an individual, then the rate. Worked Examples 1 (Mary) and 2
 *   (John) are reproduced in tests/unit/capitalGainsTax.test.ts.
 *   https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx
 * - When and how do you pay and file CGT (published 27 Oct 2026): disposals 1 Jan to 30 Nov are paid by 15 Dec of
 *   the same year; disposals 1 Dec to 31 Dec are paid by 31 Jan of the next year. The return is due by 31 Oct of the
 *   year after the disposal, even if no tax is due. (The date is 31 January, not 15 January.)
 *   https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx
 * - If you make a loss: allowable losses are set against gains of the same year; unused losses carry forward
 *   against later gains. https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/if-you-make-a-loss.aspx
 * - Tax and Duty Manual Part 19-02-05 (allowable losses), paragraph 5.5 and Examples 3, 4 and 5: CGT is charged on
 *   the year's aggregate chargeable gains after deducting the year's allowable losses and then unrelieved losses
 *   of earlier years, and then the personal exemption. Examples 3 to 5 are reproduced in the tests.
 *   https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-19/19-02-05.pdf
 * - Rate: 33% for disposals from 6 Dec 2012 to 6 Oct 2026 and 31% from 7 Oct 2026. The 31% comes from Financial
 *   Resolution No. 3 (Dáil, 6 Oct 2026), which amends TCA s.28(3) for disposals on or after 7 Oct 2026 and has
 *   effect under the Provisional Collection of Taxes Act 1927 until the Finance (No. 2) Bill 2026 is enacted.
 *   Revenue's pages already quote 31%. If the Bill is not enacted the rate would revert to 33% (around 7 Feb 2027).
 *
 * Not covered: indexation relief (assets owned before 2003), assets bought before 6 April 1974, development land
 * (33%), foreign life policies and foreign investment products (40%), venture capital funds, Revised Entrepreneur
 * Relief, principal private residence relief, other reliefs, transfers between spouses or civil partners and the
 * transfer of losses between them, foreign tax credit, non-residents, part-year gains at both rates in one tax
 * year (every gain here is taxed at the rate for the disposal date), and disposals before 6 Dec 2012.
 */
import {
  CGT_RATE_BEFORE_7_OCT_2026,
  CGT_RATE_CHANGE_DATE,
  CGT_RATE_FROM_7_OCT_2026,
} from '@/lib/taxEngine/cgtRate';

export const CGT_ANNUAL_EXEMPTION = 1_270;
/** First day of the 33% rate. Earlier disposals are not modelled. */
export const CGT_33_PERCENT_FROM = '2012-12-06';

/**
 * Where the Finance (No. 2) Bill 2026 stood on the Oireachtas bill tracker when this page was last checked.
 * Update this whenever the tracker changes. The page never says "enacted" unless `enacted` is true.
 */
export const CGT_BILL_STATUS = {
  checkedOn: '18 Dec 2026',
  enacted: false,
  summary:
    'The Oireachtas bill tracker (last updated 16 December 2026) shows the Bill passed the Dáil on 25 November 2026, completed Seanad Second, Third and Fourth Stages on 8 December 2026 and lists the Bill text as deemed to have been passed by both houses of the Oireachtas on 16 December 2026. Seanad Final Stage and Enacted (signing into law by the President) are still listed as future stages.',
  source: 'https://www.oireachtas.ie/en/bills/bill/2026/98/',
} as const;

export type CgtInput = {
  /** Date of disposal as YYYY-MM-DD. For a written contract this is usually the date of the contract. */
  disposalDate: string;
  /** Sale price, or market value for a gift or a sale for less than it was worth. */
  proceeds: number;
  /** What you paid for the asset (or its market value, where Revenue says to use that). */
  acquisitionCost: number;
  /** Money you spent that added value to the asset. */
  enhancementExpenditure: number;
  /** Solicitor, stamp duty, agent and similar costs of buying. */
  acquisitionCosts: number;
  /** Solicitor, auctioneer and similar costs of selling. */
  disposalCosts: number;
  /** Other chargeable gains in the same tax year (taxed at the same rate as this disposal). */
  otherGains: number;
  /** Other allowable losses in the same tax year. */
  otherLosses: number;
  /** Unrelieved allowable losses carried forward from earlier years. */
  lossesBroughtForward: number;
};

export type CgtResult =
  | { supported: false; reason: 'before-2012' | 'bad-date' }
  | {
      supported: true;
      rate: number;
      /** True when the 31% rate applies and is provisional until the Finance (No. 2) Bill is enacted. */
      provisional: boolean;
      /** Gain or loss on this disposal (negative = allowable loss). */
      thisGain: number;
      aggregateGains: number;
      currentYearLosses: number;
      afterCurrentYearLosses: number;
      broughtForwardUsed: number;
      afterBroughtForward: number;
      exemptionUsed: number;
      taxableGain: number;
      cgtDue: number;
      /** Losses to carry forward: unused earlier losses plus any new net loss for the year. */
      lossesCarriedForward: number;
      paymentDeadline: string;
      returnDeadline: string;
      /** What the tax would be at 33%, shown only when the 31% rate applies, for comparison. */
      cgtDueAt33: number | null;
    };

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(new Date(`${d}T00:00:00Z`).getTime());

/** Revenue: 1 Jan to 30 Nov pay by 15 Dec the same year; December disposals pay by 31 Jan the next year. */
export function cgtPaymentDeadline(day: string): string {
  const year = Number(day.slice(0, 4));
  return day.slice(5, 7) === '12' ? `${year + 1}-01-31` : `${year}-12-15`;
}

/** Revenue: file the CGT return by 31 October of the year after the disposal, even if no tax is due. */
export function cgtReturnDeadline(day: string): string {
  return `${Number(day.slice(0, 4)) + 1}-10-31`;
}

export function cgtRateForDay(day: string): number | null {
  if (!isDay(day) || day < CGT_33_PERCENT_FROM) return null;
  return day >= CGT_RATE_CHANGE_DATE ? CGT_RATE_FROM_7_OCT_2026 : CGT_RATE_BEFORE_7_OCT_2026;
}

export function calculateCgt(input: CgtInput): CgtResult {
  const day = input.disposalDate?.trim() ?? '';
  if (!isDay(day)) return { supported: false, reason: 'bad-date' };
  const rate = cgtRateForDay(day);
  if (rate === null) return { supported: false, reason: 'before-2012' };

  const thisGain = round2(
    clean(input.proceeds) -
      clean(input.acquisitionCost) -
      clean(input.enhancementExpenditure) -
      clean(input.acquisitionCosts) -
      clean(input.disposalCosts),
  );
  const aggregateGains = round2(Math.max(0, thisGain) + clean(input.otherGains));
  const currentYearLosses = round2(Math.max(0, -thisGain) + clean(input.otherLosses));
  const netCurrent = round2(aggregateGains - currentYearLosses);
  const afterCurrentYearLosses = Math.max(0, netCurrent);
  const newLoss = Math.max(0, -netCurrent);
  const bf = clean(input.lossesBroughtForward);
  const broughtForwardUsed = round2(Math.min(afterCurrentYearLosses, bf));
  const afterBroughtForward = round2(afterCurrentYearLosses - broughtForwardUsed);
  const exemptionUsed = round2(Math.min(CGT_ANNUAL_EXEMPTION, afterBroughtForward));
  const taxableGain = round2(afterBroughtForward - exemptionUsed);

  return {
    supported: true,
    rate,
    provisional: rate === CGT_RATE_FROM_7_OCT_2026,
    thisGain,
    aggregateGains,
    currentYearLosses,
    afterCurrentYearLosses,
    broughtForwardUsed,
    afterBroughtForward,
    exemptionUsed,
    taxableGain,
    cgtDue: round2(taxableGain * rate),
    lossesCarriedForward: round2(bf - broughtForwardUsed + newLoss),
    paymentDeadline: cgtPaymentDeadline(day),
    returnDeadline: cgtReturnDeadline(day),
    cgtDueAt33: rate === CGT_RATE_FROM_7_OCT_2026 ? round2(taxableGain * CGT_RATE_BEFORE_7_OCT_2026) : null,
  };
}
