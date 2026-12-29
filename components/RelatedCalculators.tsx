import Link from 'next/link';
import { BUDGET_2027 } from '@/lib/config/taxYear2027';

export type CalculatorKey =
  | 'take-home'
  | 'auto-enrolment'
  | 'rent-credit'
  | 'contractor'
  | 'contractor-vs-employee'
  | 'redundancy'
  | 'payslip-october-prsi'
  | 'rent-a-room'
  | 'marginal-rate'
  | 'budget-2027'
  | 'emergency-tax'
  | 'exit-tax'
  | 'second-income'
  | 'small-benefit'
  | 'leaving-ireland'
  | 'paye-refund-check'
  | 'capital-gains-tax'
  | 'cgt-deadlines'
  | 'cgt-december'
  | 'irish-isa';

const CALCULATORS: { key: CalculatorKey; href: string; label: string; blurb: string }[] = [
  { key: 'take-home', href: '/', label: 'Take-home pay', blurb: 'PAYE, USC and PRSI on your salary.' },
  ...(BUDGET_2027.status === 'confirmed'
    ? [{ key: 'budget-2027' as const, href: '/budget-2027', label: 'Budget 2027', blurb: 'How much better off a week in 2027.' }]
    : []),
  {
    key: 'auto-enrolment',
    href: '/auto-enrolment-calculator',
    label: 'Auto-enrolment',
    blurb: 'MyFutureFund pension contributions.',
  },
  { key: 'rent-credit', href: '/rent-tax-credit', label: 'Rent tax credit', blurb: 'What you can claim back on rent.' },
  {
    key: 'contractor',
    href: '/contractor-calculator',
    label: 'Contractor',
    blurb: 'Self-employed tax and Class S PRSI.',
  },
  {
    key: 'contractor-vs-employee',
    href: '/contractor-vs-employee',
    label: 'Contractor vs employee',
    blurb: 'Same gross as PAYE or as a sole trader.',
  },
  {
    key: 'redundancy',
    href: '/redundancy-calculator',
    label: 'Redundancy',
    blurb: 'Tax-free amount and tax on a package.',
  },
  {
    key: 'payslip-october-prsi',
    href: '/payslip-october-prsi',
    label: 'Why October pay dropped',
    blurb: 'Employee PRSI went from 4.2% to 4.35% on 1 Oct 2026.',
  },
  {
    key: 'rent-a-room',
    href: '/rent-a-room-relief',
    label: 'Rent-a-room relief',
    blurb: 'Tax-free rent from a room in your home, up to €14,000.',
  },
  {
    key: 'marginal-rate',
    href: '/marginal-tax-rate-ireland',
    label: 'Why a pay rise adds so little',
    blurb: 'Income tax, USC and PRSI on an extra €1,000.',
  },
  {
    key: 'emergency-tax',
    href: '/emergency-tax-ireland',
    label: 'Emergency tax',
    blurb: 'Why a new job took 40% and how to get it back.',
  },
  {
    key: 'second-income',
    href: '/second-income-form-12',
    label: 'Second income / Form 12',
    blurb: 'When extra income means a tax return.',
  },
  {
    key: 'small-benefit',
    href: '/small-benefit-exemption',
    label: 'Small benefit exemption',
    blurb: 'Tax-free vouchers from your employer.',
  },
  {
    key: 'irish-isa',
    href: '/savings-and-investment-account-ireland',
    label: 'Investment Account (Irish ISA)',
    blurb: '€12,000/yr cap, €50,000 tax-free threshold, launching 1 July 2027.',
  },
  {
    key: 'exit-tax',
    href: '/exit-tax-ireland',
    label: 'Exit tax (funds and ETFs)',
    blurb: 'Tax on fund gains and the 8-year rule.',
  },
  {
    key: 'paye-refund-check',
    href: '/paye-refund-check',
    label: 'PAYE refund check',
    blurb: 'Claim back overpaid tax for the past 4 years.',
  },
  {
    key: 'leaving-ireland',
    href: '/tax-back-leaving-ireland',
    label: 'Tax back when leaving Ireland',
    blurb: 'Claim your refund when you move abroad.',
  },
  {
    key: 'capital-gains-tax',
    href: '/capital-gains-tax-calculator',
    label: 'Capital gains tax calculator',
    blurb: 'CGT on a sale or gift, the €1,270 exemption and when to pay.',
  },
  {
    key: 'cgt-deadlines',
    href: '/cgt-payment-deadlines-ireland',
    label: 'CGT deadlines: 15 December and 31 January',
    blurb: 'Which payment date applies to your sale.',
  },
  {
    key: 'cgt-december',
    href: '/cgt-december-disposals-31-january',
    label: 'CGT on December sales: pay by 31 January',
    blurb: 'Dates, the Sunday deadline and how to pay.',
  },
];

export function RelatedCalculators({ current, className = '' }: { current: CalculatorKey; className?: string }) {
  const links = CALCULATORS.filter((c) => c.key !== current);
  return (
    <nav aria-labelledby="related-calculators-heading" className={`card mt-12 ${className}`}>
      <h2 id="related-calculators-heading" className="text-lg font-semibold text-ink">
        Related calculators and guides
      </h2>
      <ul className={`mt-4 grid gap-4 ${links.length > 3 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
        {links.map((c) => (
          <li key={c.key}>
            <Link
              href={c.href}
              className="font-medium text-ink underline decoration-line underline-offset-2 hover:text-brand-700"
            >
              {c.label}
            </Link>
            <p className="mt-1 text-sm text-ink-muted">{c.blurb}</p>
          </li>
        ))}
      </ul>
    </nav>
  );
}
