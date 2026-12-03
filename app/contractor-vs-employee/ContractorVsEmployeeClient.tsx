'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalculatorInput } from '@/components/CalculatorInput';
import { SelectField } from '@/components/SelectField';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { PageHeader } from '@/components/PageHeader';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { TrustStrip } from '@/components/TrustStrip';
import { GOV_PRSI_CLASS_A, GOV_PRSI_CLASS_S, REVENUE_RATES } from '@/lib/config/siteRates';
import { formatTaxYearLabel } from '@/lib/config/taxYearConfig';
import {
  annualFromDayRate,
  compareContractorVsEmployee,
  defaultCompareYear,
  supportedCompareYears,
  type ContractorVsEmployeeSide,
} from '@/lib/contractorVsEmployee';

const years = supportedCompareYears();
const link =
  'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';

function money(n: number, dp = 0): string {
  return `€${n.toLocaleString('en-IE', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;
}

function SideCard({
  title,
  subtitle,
  side,
  href,
  hrefLabel,
}: {
  title: string;
  subtitle: string;
  side: ContractorVsEmployeeSide;
  href: string;
  hrefLabel: string;
}) {
  return (
    <section className="card space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
      </div>
      <p className="font-serif text-3xl text-ink">{money(Math.round(side.net))}</p>
      <p className="text-sm text-ink-muted">
        {money(Math.round(side.netMonthly))} a month · {money(Math.round(side.netWeekly))} a week
      </p>
      <table className="w-full text-sm">
        <tbody className="divide-y divide-line">
          <tr>
            <th className="py-2 text-left font-medium text-ink">Gross</th>
            <td className="py-2 text-right tabular-nums">{money(side.gross, 2)}</td>
          </tr>
          {side.expenses > 0 ? (
            <tr>
              <th className="py-2 text-left font-medium text-ink">Expenses</th>
              <td className="py-2 text-right tabular-nums text-green-700">−{money(side.expenses, 2)}</td>
            </tr>
          ) : null}
          <tr>
            <th className="py-2 text-left font-medium text-ink">Income tax (after credits)</th>
            <td className="py-2 text-right tabular-nums">{money(side.incomeTax, 2)}</td>
          </tr>
          <tr>
            <th className="py-2 text-left font-medium text-ink">Credits used</th>
            <td className="py-2 text-right tabular-nums">{money(side.credits, 2)}</td>
          </tr>
          <tr>
            <th className="py-2 text-left font-medium text-ink">USC</th>
            <td className="py-2 text-right tabular-nums">{money(side.usc, 2)}</td>
          </tr>
          <tr>
            <th className="py-2 text-left font-medium text-ink">PRSI</th>
            <td className="py-2 text-right tabular-nums">{money(side.prsi, 2)}</td>
          </tr>
          <tr>
            <th className="py-2 text-left font-medium text-ink">Total tax</th>
            <td className="py-2 text-right tabular-nums">{money(side.totalTax, 2)}</td>
          </tr>
        </tbody>
      </table>
      <p className="text-sm">
        <Link href={href} className={link}>
          {hrefLabel}
        </Link>
      </p>
    </section>
  );
}

export default function ContractorVsEmployeeClient() {
  const [grossIncome, setGrossIncome] = useState(60000);
  const [useDayRate, setUseDayRate] = useState(false);
  const [dayRate, setDayRate] = useState(300);
  const [daysWorked, setDaysWorked] = useState(220);
  const [expenses, setExpenses] = useState(0);
  const [maritalStatus, setMaritalStatus] = useState<'single' | 'married'>('single');
  const [taxYear, setTaxYear] = useState(defaultCompareYear());

  const annualGross = useDayRate ? annualFromDayRate(dayRate, daysWorked) : grossIncome;

  const result = useMemo(
    () =>
      compareContractorVsEmployee({
        grossIncome: annualGross,
        expenses,
        maritalStatus,
        taxYear,
      }),
    [annualGross, expenses, maritalStatus, taxYear],
  );

  const contractorKeepsMore = result.netDifference > 0.005;
  const employeeKeepsMore = result.netDifference < -0.005;
  const differenceAbs = Math.abs(result.netDifference);

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Contractor vs employee">
        <p>
          Compare take-home pay on the same yearly gross as a PAYE employee and as a sole trader
          (self-employed, Class S) for the {formatTaxYearLabel(result.taxYear)}. Not for umbrella or
          limited company pay. Free to use — no account needed.
        </p>
        <TrustStrip sources={[REVENUE_RATES, GOV_PRSI_CLASS_A, GOV_PRSI_CLASS_S]} />
        <TaxDisclaimer />
      </PageHeader>

      <div className="card space-y-4">
        <h2 className="text-lg font-semibold text-ink">Your income</h2>
        <div className="flex flex-col gap-2 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="income-mode"
              checked={!useDayRate}
              onChange={() => setUseDayRate(false)}
            />
            Yearly amount (salary or contract income before expenses)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="income-mode"
              checked={useDayRate}
              onChange={() => setUseDayRate(true)}
            />
            Work it out from a day rate
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {useDayRate ? (
            <>
              <CalculatorInput label="Day rate" value={dayRate} onChange={setDayRate} prefix="€" />
              <CalculatorInput
                label="Days you expect to work this year"
                value={daysWorked}
                onChange={setDaysWorked}
                inputMode="numeric"
                hint="You choose the number of days. There is no official standard."
              />
              <p className="md:col-span-2 text-sm text-ink-muted">
                That is {money(annualGross, 2)} a year before expenses.
              </p>
            </>
          ) : (
            <CalculatorInput
              label="Yearly gross"
              value={grossIncome}
              onChange={setGrossIncome}
              prefix="€"
            />
          )}
          <CalculatorInput
            label="Allowable expenses (sole trader only)"
            value={expenses}
            onChange={setExpenses}
            prefix="€"
            hint="Left out of the PAYE side. Leave empty if you are only comparing the same gross."
          />
          <SelectField
            label="Your situation"
            value={maritalStatus}
            onChange={(v) => setMaritalStatus(v === 'married' ? 'married' : 'single')}
            options={[
              { value: 'single', label: 'Single' },
              { value: 'married', label: 'Married or civil partner (one income)' },
            ]}
          />
          <SelectField
            label="Tax year"
            value={taxYear}
            onChange={(v) => setTaxYear(Number(v))}
            options={years.map((y) => ({ value: y, label: formatTaxYearLabel(y) }))}
          />
        </div>
      </div>

      <p className="mt-6 text-base text-ink">
        {contractorKeepsMore
          ? `On this gross, the sole trader estimate is ${money(Math.round(differenceAbs))} more a year.`
          : employeeKeepsMore
            ? `On this gross, the PAYE employee estimate is ${money(Math.round(differenceAbs))} more a year.`
            : 'On this gross, both estimates take home the same amount.'}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <SideCard
          title="PAYE employee"
          subtitle="Income tax, USC and Class A PRSI, with the Personal and Employee Tax Credits."
          side={result.employee}
          href="/"
          hrefLabel="Open the take-home pay calculator"
        />
        <SideCard
          title="Sole trader (Class S)"
          subtitle="Income tax, USC and Class S PRSI on profit, with the Personal and Earned Income Tax Credits."
          side={result.contractor}
          href="/contractor-calculator"
          hrefLabel="Open the sole trader calculator"
        />
      </div>

      <section className="mt-10 space-y-4 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">What this comparison includes</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            The same yearly gross is run through the existing{' '}
            <Link href="/" className={link}>
              PAYE take-home
            </Link>{' '}
            and{' '}
            <Link href="/contractor-calculator" className={link}>
              sole trader
            </Link>{' '}
            calculators. No new tax rates are used.
          </li>
          <li>
            A PAYE employee gets the Personal Tax Credit and the Employee Tax Credit. A sole trader
            gets the Personal Tax Credit and the Earned Income Tax Credit instead (no Employee Tax
            Credit).
          </li>
          <li>
            Employees pay Class A PRSI. Sole traders pay Class S PRSI, including the annual minimum
            where it applies. USC can include a 3% surcharge on non-PAYE income above €100,000 for
            the sole trader.
          </li>
          <li>
            On the same mid-range gross with no expenses, take-home is often the same in 2026,
            because the credit amounts match and PRSI is charged at the same blended rate. The
            gap shows up at low profit (the Class S annual minimum), above €100,000 (the 3% USC
            surcharge on non-PAYE income), and when you enter sole-trader expenses.
          </li>
          <li>
            A contract day rate is often higher than a salary because the hirer does not pay
            employer PRSI, holiday pay or pension. This page does not add those costs, because
            employer PRSI is not in the take-home engines.
          </li>
        </ul>
        <p>
          Sources:{' '}
          <a href={REVENUE_RATES.href} className={link} target="_blank" rel="noopener noreferrer">
            Revenue tax rates, bands and reliefs
          </a>
          ,{' '}
          <a href={GOV_PRSI_CLASS_A.href} className={link} target="_blank" rel="noopener noreferrer">
            gov.ie PRSI Class A
          </a>
          ,{' '}
          <a href={GOV_PRSI_CLASS_S.href} className={link} target="_blank" rel="noopener noreferrer">
            gov.ie PRSI Class S
          </a>
          .
        </p>
      </section>

      <RelatedCalculators current="contractor-vs-employee" />
    </main>
  );
}
