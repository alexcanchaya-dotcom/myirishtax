/**
 * Revenue's CGT payment dates, for the Professional upgrade note on CGT pages.
 * Disposals from 1 January to 30 November are paid by 15 December of the same year;
 * disposals in December are paid by 31 January of the following year.
 * Source: Revenue, "When and how do you pay and file CGT?"
 * https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx
 */
/** The tax year the CGT note talks about. Update each year (a test checks the dates it produces). */
export const CGT_NOTE_TAX_YEAR = 2026;

export function cgtDeadlineDates(taxYear: number): { janToNov: string; december: string } {
  return {
    janToNov: '15 December ' + taxYear,
    december: '31 January ' + (taxYear + 1),
  };
}
