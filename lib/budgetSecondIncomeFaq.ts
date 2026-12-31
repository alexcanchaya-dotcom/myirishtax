import type { FaqItem } from '@/components/Faq';

/** Plain-text FAQ built only from figures already on /budget-2027 (drives the visible FAQ and FAQPage JSON-LD). */
export const BUDGET_2027_FAQ: FaqItem[] = [
  {
    q: 'When do the Budget 2027 income tax and USC changes start?',
    a: 'Most Budget 2027 income tax and USC changes start on 1 January 2027. Employee Class A PRSI is 4.35% from 1 January 2027 and rises to 4.5% on 1 October 2027 under the Social Welfare (Miscellaneous Provisions) Act 2024.',
  },
  {
    q: 'How do the 2027 income tax bands and credits change?',
    a: 'Income tax rates stay at 20% and 40%. The 20% standard rate band rises to €46,500 for a single person (from €44,000), €55,500 for a one-income married couple or civil partners (plus up to €37,500 for a second earner), and €50,500 for a single parent. Personal, employee (PAYE) and earned income credits each rise from €2,000 to €2,125 (€4,250 for a married couple or civil partners), and the home carer credit rises from €1,950 to €2,050.',
  },
  {
    q: 'What changes for USC and the rent tax credit in 2027?',
    a: 'USC rates stay at 0.5%, 2%, 3% and 8%, and the €13,000 exemption threshold is unchanged. The 2% USC band ceiling rises from €28,700 to €30,300, and the top 8% rate still applies above €70,044. The rent tax credit rises from €1,000 to €1,150 a year (€2,000 to €2,300 for a couple taxed jointly), and the Rent-a-Room limit rises from €14,000 to €16,000.',
  },
  {
    q: 'Are the Budget 2027 figures final law yet?',
    a: 'The 2027 figures on this page are checked against the Finance (No. 2) Bill 2026 (Bill No. 98 of 2026). Rates and bands only become final law once the Bill is enacted.',
  },
];

/** Plain-text FAQ built only from what /second-income-form-12 already says (drives the visible FAQ and FAQPage JSON-LD). */
const secondIncomeFaqItems: FaqItem[] = [
  {
    q: 'My rental profit is €6,000. Can I use Form 12?',
    a: 'No. Over €5,000 net, you must register for self-assessment and file a Form 11 through ROS.',
  },
  {
    q: 'I sold some old clothes online. Is that income?',
    a: "Selling personal items you no longer need is unlikely to be a trade. Revenue's example: a €500 bag sold for €400 made no profit, so there was nothing to declare.",
  },
  {
    q: 'I sold shares at a profit. Is Form 12 enough?',
    a: 'You can report the gain on the paper Form 12 or Form CG1, not the online Form 12. Pay the CGT by the payment dates above.',
  },
  {
    q: 'What are the deadlines for Form 12, Form 11 and PAYE refund claims?',
    a: 'Form 12 and Form 11 for 2025 are due by 31 October 2026 (18 November 2026 if you pay and file Form 11 through ROS, with 2026 preliminary tax due at the same time). For refunds and extra credits, you have four years from the end of a tax year, so 2022 returns must be in by 31 December 2026.',
  },
];

export const SECOND_INCOME_FAQ: FaqItem[] = secondIncomeFaqItems.map((item) => ({
  ...item,
  a: item.a.replace(
    'Form 12 and Form 11 for 2025 are due by 31 October 2026 (18 November 2026 if you pay and file Form 11 through ROS, with 2026 preliminary tax due at the same time).',
    'Form 12 and Form 11 for 2025 were due by 31 October 2026 (18 November 2026 for payment and filing of Form 11 through ROS, with 2026 preliminary tax due at the same time). The next standard filing date, for 2026 returns, is 31 October 2027.',
  ),
}));
