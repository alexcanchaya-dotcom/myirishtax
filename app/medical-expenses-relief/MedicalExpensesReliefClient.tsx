'use client';

import { useMemo, useState } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { SelectField } from '@/components/SelectField';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { calculateMedicalExpensesRelief, type Household } from '@/lib/medicalExpensesRelief';

const HEALTH = 'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/index.aspx';
const NURSING =
  'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/nursing-home-and-additional-nursing-care-expenses.aspx';
const CLAIM =
  'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/how-do-you-claim-health-expenses.aspx';
const BANDS =
  'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx?year=2026';
const TDM =
  'https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-15/15-01-12.pdf';
const CITIZENS =
  'https://www.citizensinformation.ie/en/money-and-tax/tax/income-tax-credits-and-reliefs/taxation-and-medical-expenses/';

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const euro0 = (n: number) => `€${n.toLocaleString('en-IE', { maximumFractionDigits: 0 })}`;

const HOUSEHOLDS: Household[] = ['single', 'single-parent', 'married-one-income', 'married-two-incomes'];

export default function MedicalExpensesReliefClient() {
  // Revenue TDM Part 15-01-12, section 4, Example 1: single, €60,000, €5,000 health expenses of which
  // €3,000 nursing home → refund €1,600.
  const [otherExpenses, setOtherExpenses] = useState(2_000);
  const [nursingHomeFees, setNursingHomeFees] = useState(3_000);
  const [income, setIncome] = useState(60_000);
  const [spouseIncome, setSpouseIncome] = useState(0);
  const [incomeTaxPaid, setIncomeTaxPaid] = useState(0);
  const [household, setHousehold] = useState<Household>('single');

  const r = useMemo(
    () => calculateMedicalExpensesRelief({
        otherExpenses,
        nursingHomeFees,
        income,
        spouseIncome,
        household,
        // Empty or 0 means "not entered": no cap is applied.
        incomeTaxPaid: incomeTaxPaid > 0 ? incomeTaxPaid : undefined,
      }),
    [otherExpenses, nursingHomeFees, income, spouseIncome, household, incomeTaxPaid],
  );

  const twoIncomes = household === 'married-two-incomes';

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Medical expenses tax relief">
        <p>
          Estimate the income tax you can claim back on health (medical) expenses. Most qualifying
          expenses get relief at 20%. Nursing home fees can get relief at up to 40%, depending on how
          much of your income is taxed at the higher rate. The relief reduces income tax only, not USC
          or PRSI.
        </p>
        <TrustStrip
          sources={[
            { label: 'Revenue', href: HEALTH },
            { label: 'Revenue manual', href: TDM },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <div className="card grid gap-4 md:grid-cols-2">
        <CalculatorInput
          label="Other qualifying health expenses you paid (year)"
          value={otherExpenses}
          onChange={setOtherExpenses}
          prefix="€"
          hint="Doctor and consultant fees, prescriptions, non-routine dental treatment and similar. Leave out anything paid back by insurance, the HSE or compensation."
        />
        <CalculatorInput
          label="Nursing home fees you paid (year)"
          value={nursingHomeFees}
          onChange={setNursingHomeFees}
          prefix="€"
          hint="Only a nursing home with 24-hour on-site nursing care. Leave out the part paid by the HSE, including Fair Deal support."
        />
        <CalculatorInput
          label="Your income for the year"
          value={income}
          onChange={setIncome}
          prefix="€"
          hint="The income of the person claiming, before this relief."
        />
        <SelectField
          label="Your circumstances"
          value={household}
          onChange={(v) => setHousehold(HOUSEHOLDS.includes(v as Household) ? (v as Household) : 'single')}
          options={[
            { value: 'single', label: 'Single, widowed or surviving civil partner' },
            { value: 'single-parent', label: 'Single parent (Single Person Child Carer Credit)' },
            { value: 'married-one-income', label: 'Married or civil partnership, one income' },
            { value: 'married-two-incomes', label: 'Married or civil partnership, two incomes' },
          ]}
          hint="Sets your 2026 standard rate cut-off point, which decides how much nursing home relief is at 40%."
        />
        {twoIncomes ? (
          <CalculatorInput
            label="Your spouse's or civil partner's income for the year"
            value={spouseIncome}
            onChange={setSpouseIncome}
            prefix="€"
            hint="Used for the increased standard rate band: €53,000 plus the lower of €35,000 or the lower earner's income."
          />
        ) : null}
        <CalculatorInput
          label="Income tax you paid for the year (optional)"
          value={incomeTaxPaid}
          onChange={setIncomeTaxPaid}
          prefix="€"
          hint="After tax credits, from your payslips or Revenue myAccount. If you enter it, the refund will not be more than this. Leave empty if you do not know."
        />
      </div>

      <section aria-live="polite" className="card mt-6 space-y-3 text-sm text-ink">
        <h2 className="text-lg font-semibold">Your estimate</h2>
        <p>
          Standard rate cut-off point used: {euro0(r.standardRateBand)}. Income above it is taxed at
          40%.
        </p>
        <p>
          Other health expenses: {euro(r.otherExpenses)} at 20% = {euro(r.otherRelief)}
        </p>
        {r.nursingHomeFees > 0 ? (
          <>
            {r.nursingAtHigherRate > 0 ? (
              <p>
                Nursing home fees at 40%: {euro(r.nursingAtHigherRate)} = {euro(r.nursingHigherRateRelief)}
              </p>
            ) : null}
            {r.nursingAtStandardRate > 0 ? (
              <p>
                Nursing home fees at 20%: {euro(r.nursingAtStandardRate)} = {euro(r.nursingStandardRateRelief)}
              </p>
            ) : null}
          </>
        ) : null}
        {r.nursingNotDeductible > 0 ? (
          <p>
            {euro(r.nursingNotDeductible)} of the nursing home fees is more than your income, so it
            cannot be deducted.
          </p>
        ) : null}
        <p className="font-serif text-2xl">Income tax you may get back: {euro(r.totalRelief)}</p>
        {r.cappedByTaxPaid ? (
          <p>
            The relief due is {euro(r.reliefBeforeCap)}, but you paid only {euro(incomeTaxPaid)} income
            tax, and Revenue gives this relief as a refund of tax paid. So the refund is limited to{' '}
            {euro(r.totalRelief)}. {euro(r.reliefLostToCap)} of the relief is not refunded.
          </p>
        ) : null}
        <p className="text-ink-muted">
          {incomeTaxPaid > 0
            ? 'You entered the income tax you paid, so the refund is limited to that amount.'
            : 'You did not enter the income tax you paid, so no limit is applied. The refund cannot be more than the income tax you paid for the year, so add it above if your tax bill is low.'}
        </p>
      </section>

      <section className="mt-10 space-y-4 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">How the figures are worked out</h2>
        <p>
          Revenue gives relief on most health expenses at the standard rate of 20%. Nursing home fees
          are different: they are deducted from your total income, so they reduce the part of your
          income taxed at 40% first. Only the nursing home fees up to the amount of income above your
          standard rate cut-off point get 40%. The rest gets 20%.
        </p>
        <p>
          Official example (Revenue manual, Example 1): a single person with income of €60,000 paid
          €5,000 of qualifying health expenses, of which €3,000 was nursing home fees. The income above
          the €44,000 cut-off is €16,000, so all €3,000 of nursing home fees gets 40% (€1,200). The
          other €2,000 gets 20% (€400). Refund: €1,600. The calculator starts with these figures so you
          can change them.
        </p>
        <p>
          Official example (Revenue manual, Example 2): a single person with income of €46,000 paid
          €10,000, of which €9,000 was nursing home fees. Only €2,000 of income was above the cut-off,
          so €2,000 of the nursing home fees gets 40% (€800) and €7,000 gets 20% (€1,400). The other
          €1,000 gets 20% (€200). Refund: €2,400.
        </p>
        <h2 className="text-xl font-semibold text-ink">What qualifies</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Healthcare carried out or recommended by a registered practitioner, such as doctor and
            consultant fees, prescribed drugs and medicines, physiotherapy prescribed by a doctor, and
            maternity care.
          </li>
          <li>
            Non-routine dental treatment, such as crowns, root canal treatment, orthodontics and
            surgical extraction of wisdom teeth. Your dentist fills in a Med 2 form for this.
          </li>
          <li>
            Routine dental treatment (fillings, extractions, scaling, dentures) and routine eye tests,
            glasses and contact lenses do not qualify.
          </li>
          <li>
            You can claim for expenses you paid for yourself, a family member or anyone else. You
            cannot claim amounts paid back by insurance, the HSE or compensation.
          </li>
        </ul>
        <p>
          See{' '}
          <a href={CITIZENS} className={link} target="_blank" rel="noopener noreferrer">
            Citizens Information: tax relief on medical expenses
          </a>{' '}
          and{' '}
          <a href={NURSING} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: nursing home expenses
          </a>
          .
        </p>
        <h2 className="text-xl font-semibold text-ink">What this estimate does not cover</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Working out your income tax after credits. You can enter the income tax you paid to limit the
            refund. Revenue says you must have paid tax in the year to benefit.
          </li>
          <li>
            Age exemption limits and marginal relief for people aged 65 or over, and pension
            contributions.
          </li>
          <li>
            Married couples taxed separately, or cases where the second-earner band increase cannot be
            used by one spouse. The estimate assumes jointly assessed couples with the bands used in
            the best way.
          </li>
          <li>Health insurance premiums, which get tax relief at source, not through this claim.</li>
        </ul>
        <h2 className="text-xl font-semibold text-ink">How to claim</h2>
        <p>
          Claim through Revenue myAccount (PAYE) or ROS (self-assessed), during the year or on your
          Income Tax Return after the year ends. You can claim for the last four years, one year at a
          time, and should keep receipts for six years. See{' '}
          <a href={CLAIM} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: how to claim health expenses
          </a>
          . The 2026 standard rate bands are on{' '}
          <a href={BANDS} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: tax rates, bands and reliefs
          </a>
          .
        </p>
      </section>

      <RelatedCalculators current="medical-expenses" />
    </main>
  );
}
