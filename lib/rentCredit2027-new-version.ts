// New version of the /rent-tax-credit FAQ and schema copy.
// Source: Department of Finance, 28 December 2026.
import type { FaqItem } from '@/components/Faq';
import { RENT_CREDIT_FAQ, RENT_CREDIT_APP } from '@/lib/exitRentSeo';

export const RENT_CREDIT_2027_SOURCE =
  'https://www.gov.ie/en/department-of-finance/press-releases/rent-tax-credit-to-rise-to-2300-for-couples-from-new-year-t%C3%A1naiste/';

export const RENT_CREDIT_2027_FAQ: FaqItem[] = [
  {
    q: 'How much is the rent tax credit?',
    a: 'The credit is 20% of the rent you paid, up to a yearly limit. For 2027 and 2028 it is worth up to €1,150 per year for a single person, or €2,300 for a jointly assessed couple. For 2024 to 2026 it is up to €1,000, or €2,000 for a couple. For 2022 and 2023 it was €500, or €1,000 for a couple.'
  },
  {
    q: 'What changes for the rent tax credit in 2027?',
    a: 'From 1 January 2027, the maximum credit increases to €1,150 for a single person and €2,300 for a jointly assessed couple, for both 2027 and 2028. The credit is still 20% of your rent, up to that limit. A single person reaches the maximum at €5,750 of rent in the year, and a jointly assessed couple at €11,500. The existing eligibility conditions continue to apply, and the credit runs until the end of 2028.'
  },
  {
    q: 'What is the deadline to claim the rent tax credit for 2022?',
    a: 'You have 4 years from the end of the tax year to claim, so the 2022 claim deadline is 31 December 2026 and the 2023 deadline is 31 December 2027. From 1 January 2027, 2022 can no longer be claimed.'
  },
  ...RENT_CREDIT_FAQ.slice(2)
];

export const RENT_CREDIT_2027_APP = {
  ...RENT_CREDIT_APP,
  description:
    'Check your rent tax credit for 2022 to 2027. For 2027: up to €1,150, or €2,300 for a jointly assessed couple. For 2024 to 2026: up to €1,000, or €2,000 for a couple. Free, based on published rates; not advice.'
};
