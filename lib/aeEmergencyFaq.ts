import type { FaqItem } from '@/components/Faq';

/** Plain-text FAQ built only from what this page already says (drives the visible FAQ and FAQPage JSON-LD). */
export const AUTO_ENROLMENT_FAQ: FaqItem[] = [
  {
    q: 'Who is auto-enrolled into MyFutureFund?',
    a: 'Employees aged 23 to 60, earning €20,000 or more a year, who are not already in a qualifying workplace pension. The self-employed are not included.',
  },
  {
    q: 'When can I opt out of auto-enrolment?',
    a: 'You must stay enrolled for at least 6 months. You can opt out during months 7 and 8 after enrolment. If you opt out, you are automatically re-enrolled after 2 years.',
  },
  {
    q: 'How much do I, my employer and the State pay in?',
    a: 'In years 1 to 3 (2026 to 2028) you pay 1.5%, your employer 1.5% and the State 0.5%, on earnings up to €80,000. Rates rise in steps to 6%, 6% and 2% from 2035.',
  },
  {
    q: 'Do I get income tax relief on auto-enrolment contributions?',
    a: 'No. Employee contributions do not get income tax relief. The benefit comes from the employer match and the State top-up.',
  },
];

/** Plain-text FAQ built only from what this page already says (drives the visible FAQ and FAQPage JSON-LD). */
export const EMERGENCY_TAX_FAQ: FaqItem[] = [
  {
    q: 'Why am I on emergency tax?',
    a: 'Your employer uses emergency tax when it cannot get a Revenue Payroll Notification (RPN) for you. To avoid it, your employer must have your PPSN and your job must be registered with Revenue.',
  },
  {
    q: 'How much does emergency tax take?',
    a: 'With no PPSN, all your pay is taxed at 40%. With a PPSN but the job not registered, you get the single 20% band for the week for the first four weeks, then 40% on all pay from week 5. No tax credits are given, and USC is a flat 8% (2026 and 2027).',
  },
  {
    q: 'How do I get off emergency tax?',
    a: 'Give your employer your PPSN and register the job in Revenue myAccount under PAYE Services. For a second job, split your tax credits and rate band between the jobs in myAccount. Your employer then gets an RPN and stops emergency tax.',
  },
  {
    q: 'Do I get the extra tax back?',
    a: 'Once your employer has a cumulative RPN, it works out the right tax since January and refunds overpaid income tax and USC on your next pay day.',
  },
];
