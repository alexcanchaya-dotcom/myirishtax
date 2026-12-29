import type { FaqItem } from '@/components/Faq';
import { BUDGET_2027_FAQ } from '@/lib/budgetSecondIncomeFaq';

/**
 * New FAQ questions from January 2027 PAYE articles 1 and 2 (new version), merged into the single
 * /budget-2027 FAQ. Questions that repeat BUDGET_2027_FAQ (start date, unchanged rates) are not repeated.
 */
export const JANUARY_2027_PAYE_FAQ: FaqItem[] = [
  {
    q: 'Why is my PRSI higher in 2027 when income tax went down?',
    a: 'Employee PRSI went from 4.2% to 4.35% on 1 October 2026, so 2027 has a full year at the higher rate, and it rises to 4.5% on 1 October 2027.',
  },
  {
    q: 'Where do I see my tax credits?',
    a: 'On your Tax Credit Certificate, in the "My Documents" folder in myAccount.',
  },
  {
    q: 'Is auto-enrolment tax deductible?',
    a: 'No. Your own MyFutureFund contributions get no income tax relief, but your employer and the State still add to your pot.',
  },
  {
    q: 'How much better off is a single worker on €60,000?',
    a: 'About €676 more take-home over the full year in 2027, about €13.00 a week.',
  },
];

/** The one FAQ list for /budget-2027: the existing questions, then the new January 2027 ones. */
export const BUDGET_2027_FAQ_WITH_JANUARY_2027_PAYE: FaqItem[] = [...BUDGET_2027_FAQ, ...JANUARY_2027_PAYE_FAQ];
