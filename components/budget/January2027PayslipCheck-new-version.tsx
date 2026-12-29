import Link from 'next/link';
import { buildBudgetTable } from '@/lib/budget/budgetTable';

const h2 = 'text-xl font-semibold text-ink';
const h3 = 'mt-6 text-lg font-semibold text-ink';
const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';

/**
 * Article 1 of the January 2027 PAYE drafts (new version): dated checklist section on /budget-2027,
 * placed below the "What changed" copy. Anchor: #january-2027-payslip-check.
 */
export function January2027PayslipCheck() {
  const single45 = buildBudgetTable(2026, 2027).single.find((r) => r.income === 45000);

  return (
    <section id="january-2027-payslip-check" data-testid="january-2027-payslip-check">
      <h2 className={h2}>January 2027 payslip check: what to look at on your first payslip of the year</h2>
      <p className="mt-3">
        Your first payslip of 2027 can look different from December&apos;s for several reasons at once. Here is a
        short checklist, in the order the lines usually appear.
      </p>

      <h3 className={h3}>1. Check your 2027 Tax Credit Certificate</h3>
      <p className="mt-3">
        Your Tax Credit Certificate (TCC) sets out your tax credits, reliefs and rate band, and your USC rates and
        rate band, for the tax year. You can view, print or download it in the &quot;My Documents&quot; folder in
        Revenue myAccount: sign in, open &quot;My Documents&quot; at the top right, pick the year, then view the TCC.
        Compare the credits and rate band on it with the tax taken on your payslip. If something looks wrong, you can
        ask Revenue for a new TCC through MyEnquiries.
      </p>

      <h3 className={h3}>2. Budget 2027 changes that start in January 2027</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        <li>
          The point where you start paying 40% income tax rises from €44,000 to €46,500 if you are single; from
          €53,000 to €55,500 for a married couple or civil partners with one income; and from €48,000 to €50,500 for a
          single parent with the Single Person Child Carer Credit.
        </li>
        <li>The personal tax credit rises from €2,000 to €2,125, and the employee (PAYE) tax credit from €2,000 to €2,125.</li>
        <li>The 2% USC band now ends at €30,300 (it was €28,700). USC rates stay at 0.5%, 2%, 3% and 8%.</li>
        <li>Employee PRSI is 4.35% from 1 January 2027, rising to 4.5% on 1 October 2027.</li>
        <li>
          The rent tax credit rises from €1,000 to €1,150 a year (€2,000 to €2,300 for a couple taxed jointly), if you
          claim it.
        </li>
      </ul>
      <p className="mt-3">
        These figures are set out in the Finance (No. 2) Act 2026 (No. 46 of 2026), signed on 22 December 2026
        according to president.ie.
        {single45
          ? ` For a worked comparison, a single person on €45,000 is €${single45.diffWeek.toFixed(2)} a week better off in 2027 (+€${Math.round(single45.diffYear)} a year), as shown in the tables further up this page.`
          : ''}
      </p>

      <h3 className={h3}>3. Auto-enrolment (MyFutureFund) deductions</h3>
      <p className="mt-3">
        If you are in MyFutureFund, your own contribution comes off your pay. In 2026, 2027 and 2028 you pay 1.5% of
        gross pay, your employer pays 1.5% and the State adds 0.5%. Contributions stop once your pay reaches €80,000
        in the year. Unlike a private pension, your own contributions get no income tax relief. You are enrolled
        automatically if you are an employee aged 23 to 60, earn €20,000 or more a year, and do not pay into a pension
        through payroll in that job. See the{' '}
        <Link href="/auto-enrolment-calculator" className={link}>
          auto-enrolment calculator
        </Link>
        .
      </p>

      <h3 className={h3}>4. Emergency tax</h3>
      <p className="mt-3">
        If a new job took far more tax than expected, you may be on emergency tax. Your employer uses it when it
        cannot get a Revenue Payroll Notification (RPN) for you. No tax credits are given while you are on emergency
        tax. See{' '}
        <Link href="/emergency-tax-ireland" className={link}>
          emergency tax
        </Link>
        .
      </p>

      <h3 className={h3}>5. PRSI and USC lines</h3>
      <p className="mt-3">
        Check the PRSI line against 4.35% from 1 January 2027. Check the USC line: if your income is €13,000 or less
        you still pay no USC, and the top 8% USC rate still starts above €70,044. The{' '}
        <Link href="/effective-tax-rate-ireland" className={link}>
          effective tax rate page
        </Link>{' '}
        shows how much of your salary goes in income tax, USC and PRSI together.
      </p>
      <p className="mt-3">
        Check your own numbers with the{' '}
        <Link href="/?year=2027" className={link}>
          take-home pay calculator
        </Link>
        , which opens with 2027 already picked. For the credits and reliefs worth checking, see{' '}
        <Link href="/tax-credits-reliefs-ireland" className={link}>
          tax credits and reliefs in Ireland
        </Link>
        .
      </p>
    </section>
  );
}
