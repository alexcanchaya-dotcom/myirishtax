/**
 * Help to Buy (HTB) refund estimate (s.477C TCA 1997).
 *
 * Sources:
 * - Revenue, "Help to Buy (HTB) Scheme: How much can you claim?" (published 1 January 2026):
 *   https://www.revenue.ie/en/property/help-to-buy-incentive/how-much-can-you-claim.aspx
 *   The amount is the lesser of (a) the cap, (b) 10% of the purchase value of a new home (or the approved
 *   valuation of a self-build), or (c) the Income Tax and DIRT paid for the four tax years before the
 *   application. The cap is €30,000 where the contract is signed (or the first mortgage drawdown for a
 *   self-build) from 23 July 2020 to 6 October 2026, and €35,000 from 7 October 2026 to 31 December 2029.
 *   The cap applies per property, however many people buy it. USC and PRSI are not counted.
 * - Revenue Tax and Duty Manual Part 15-01-46 "Help to Buy (HTB) Scheme" (last updated December 2024):
 *   https://www.revenue.ie/en/tax-professionals/tdm-wm/income-tax-capital-gains-tax-corporation-tax/part-15/15-01-46.pdf
 *   Paragraph 5.4: the purchase value / approved valuation must not exceed €500,000 or the property does not
 *   qualify. Paragraphs 12 and 13: worked examples 12.1, 12.2, 12.3, 12.7, 13.1 and 13.2 (these use the
 *   €30,000 cap, which applied when the manual was written).
 * - Written answer from the Tánaiste and Minister for Finance, 20 October 2026 (Houses of the Oireachtas):
 *   https://www.oireachtas.ie/en/debates/question/2026-10-20/section/270/
 *   Confirms €35,000 from 7 October 2026, 10% of the purchase price, four years of Income Tax and DIRT, and
 *   the €500,000 limit.
 *
 * Not covered: the original 2017 to 22 July 2020 rates (€20,000 / 5%), contracts after 31 December 2029,
 * the other conditions (first-time buyer, new build subject to VAT, qualifying mortgage with at least 70%
 * loan-to-value, five years' occupation, tax compliance), and how the tax of a jointly assessed couple is
 * split between them (enter the combined total for everyone who is buying).
 */

export const HTB_MAX_PURCHASE_VALUE = 500_000;
export const HTB_PERCENT = 0.1;

export type HtbPeriod = 'from-7-oct-2026' | '23-jul-2020-to-6-oct-2026';

export const HTB_CAPS: Record<HtbPeriod, number> = {
  'from-7-oct-2026': 35_000,
  '23-jul-2020-to-6-oct-2026': 30_000,
};

export type HtbInput = {
  /** Purchase value of a new home, or the approved valuation of a self-build. */
  purchaseValue: number;
  /** Income Tax paid in the four tax years before the application, for everyone claiming. */
  incomeTaxPaid: number;
  /** DIRT paid in the same four years. Counted after Income Tax, only up to the limit. */
  dirtPaid: number;
  period: HtbPeriod;
};

export type HtbLimit = 'cap' | 'ten-percent' | 'tax-paid' | 'none';

export type HtbResult = {
  purchaseValue: number;
  cap: number;
  /** False when the purchase value is over €500,000: no Help to Buy at all. */
  eligibleByPrice: boolean;
  tenPercent: number;
  incomeTaxPaid: number;
  dirtPaid: number;
  taxAndDirtPaid: number;
  /** The amount from Income Tax first, then DIRT up to the limit (Revenue TDM paragraph 13). */
  fromIncomeTax: number;
  fromDirt: number;
  refund: number;
  limitedBy: HtbLimit;
};

function clean(n: number | undefined): number {
  if (n === undefined || !Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

/** Round to the nearest cent (half up). */
export function roundEuro(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateHelpToBuy(input: HtbInput): HtbResult {
  const purchaseValue = clean(input.purchaseValue);
  const incomeTaxPaid = clean(input.incomeTaxPaid);
  const dirtPaid = clean(input.dirtPaid);
  const cap = HTB_CAPS[input.period] ?? HTB_CAPS['from-7-oct-2026'];
  const eligibleByPrice = purchaseValue > 0 && purchaseValue <= HTB_MAX_PURCHASE_VALUE;
  const tenPercent = roundEuro(purchaseValue * HTB_PERCENT);
  const taxAndDirtPaid = roundEuro(incomeTaxPaid + dirtPaid);

  const limit = eligibleByPrice ? Math.min(cap, tenPercent) : 0;
  const fromIncomeTax = roundEuro(Math.min(incomeTaxPaid, limit));
  const fromDirt = roundEuro(Math.min(dirtPaid, Math.max(0, limit - fromIncomeTax)));
  const refund = roundEuro(fromIncomeTax + fromDirt);

  let limitedBy: HtbLimit = 'none';
  if (eligibleByPrice && refund > 0) {
    if (taxAndDirtPaid <= limit) limitedBy = 'tax-paid';
    else limitedBy = tenPercent <= cap ? 'ten-percent' : 'cap';
  }

  return {
    purchaseValue,
    cap,
    eligibleByPrice,
    tenPercent,
    incomeTaxPaid,
    dirtPaid,
    taxAndDirtPaid,
    fromIncomeTax,
    fromDirt,
    refund,
    limitedBy,
  };
}
