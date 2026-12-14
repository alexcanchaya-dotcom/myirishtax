/**
 * Public CGT deadline wording that depends on today's Irish calendar day.
 *
 * From 16 December to 31 January the copy leads with 31 January for December disposals and says the 15 December
 * payment date has passed for disposals from 1 January to 30 November. It links Revenue for late payment and
 * never quotes interest figures. Outside that window every function returns the wording as built.
 *
 * Used on the server (ISR pages, revalidated hourly) and in the browser (client parts correct the text right
 * after the page loads), so the switch happens without a redeploy.
 */
import { cgtFunnelFor } from './cgtDeadlines';

export const CGT_REVENUE_WHEN_URL =
  'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx';

/** True from 16 December to 31 January (Irish day): the 15 December date has passed, 31 January is next. */
export function cgtSwitchedToJanuary(now: Date | string | number): boolean {
  const f = cgtFunnelFor(now);
  return f !== null && f.phase !== 'before-dec-15';
}

export const CGT_CALC_TITLE = 'CGT Calculator Ireland 2026: 31% Rate, Pay by 15 Dec/31 Jan';
export const CGT_CALC_TITLE_SWITCHED = 'CGT Calculator Ireland 2026: 31% Rate, December Sales Due 31 Jan';
export const CGT_CALC_DESCRIPTION =
  'Estimate Irish capital gains tax: 31% rate from 7 Oct 2026 (provisional), €1,270 exemption, pay by 15 Dec or 31 Jan. Free. Estimate only, not tax advice.';
export const CGT_CALC_DESCRIPTION_SWITCHED =
  'Estimate Irish capital gains tax: 31% rate from 7 Oct 2026 (provisional), €1,270 exemption. December 2026 sales: pay by 31 Jan 2027. Free. Not tax advice.';

export const CGT_ARTICLE_TITLE = 'CGT Payment Deadlines in Ireland: 15 Dec and 31 Jan';
export const CGT_ARTICLE_TITLE_SWITCHED = 'CGT Payment Deadlines in Ireland: December Sales Due 31 Jan 2027';

export const CGT_HOME_LINK = 'capital gains tax (due 15 December or 31 January)';
export const CGT_HOME_LINK_SWITCHED = 'capital gains tax (December 2026 sales due 31 January 2027)';

export const CGT_FAQ_WHEN_ANSWER =
  'It depends on when you sold. For disposals between 1 January and 30 November, pay by 15 December of the same year. For disposals in December, pay by 31 January of the next year. For 2026 that means 15 December 2026 and 31 January 2027 (Revenue).';
export const CGT_FAQ_WHEN_ANSWER_SWITCHED =
  'It depends on when you sold. For disposals in December 2026, pay by 31 January 2027. The payment date for disposals from 1 January to 30 November 2026 was 15 December 2026, which has passed. For disposals between 1 January and 30 November, pay by 15 December of the same year. If a payment is late, see the Revenue page on when and how to pay and file CGT.';

export function cgtCalcTitle(now: Date | string | number): string {
  return cgtSwitchedToJanuary(now) ? CGT_CALC_TITLE_SWITCHED : CGT_CALC_TITLE;
}
export function cgtCalcDescription(now: Date | string | number): string {
  return cgtSwitchedToJanuary(now) ? CGT_CALC_DESCRIPTION_SWITCHED : CGT_CALC_DESCRIPTION;
}
export function cgtArticleTitle(now: Date | string | number): string {
  return cgtSwitchedToJanuary(now) ? CGT_ARTICLE_TITLE_SWITCHED : CGT_ARTICLE_TITLE;
}
export function cgtHomeLinkText(now: Date | string | number): string {
  return cgtSwitchedToJanuary(now) ? CGT_HOME_LINK_SWITCHED : CGT_HOME_LINK;
}
export function cgtFaqWhenAnswer(now: Date | string | number): string {
  return cgtSwitchedToJanuary(now) ? CGT_FAQ_WHEN_ANSWER_SWITCHED : CGT_FAQ_WHEN_ANSWER;
}
