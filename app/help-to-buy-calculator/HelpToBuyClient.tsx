'use client';

import { useMemo, useState } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { SelectField } from '@/components/SelectField';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { calculateHelpToBuy, HTB_MAX_PURCHASE_VALUE, type HtbPeriod } from '@/lib/helpToBuy';

const HOW_MUCH = 'https://www.revenue.ie/en/property/help-to-buy-incentive/how-much-can-you-claim.aspx';
const OVERVIEW = 'https://www.revenue.ie/en/property/help-to-buy-incentive/index.aspx';
const TDM =
  'https://www.revenue.ie/en/tax-professionals/tdm-wm/income-tax-capital-gains-tax-corporation-tax/part-15/15-01-46.pdf';
const PQ = 'https://www.oireachtas.ie/en/debates/question/2026-10-20/section/270/';

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const euro0 = (n: number) => `€${n.toLocaleString('en-IE', { maximumFractionDigits: 0 })}`;

export default function HelpToBuyClient() {
  // Revenue TDM Part 15-01-46, Example 13.1 (Susan): €500,000 home, €15,900 income tax + €3,800 DIRT → €19,700.
  const [purchaseValue, setPurchaseValue] = useState(500_000);
  const [incomeTaxPaid, setIncomeTaxPaid] = useState(15_900);
  const [dirtPaid, setDirtPaid] = useState(3_800);
  const [period, setPeriod] = useState<HtbPeriod>('from-7-oct-2026');

  const r = useMemo(
    () => calculateHelpToBuy({ purchaseValue, incomeTaxPaid, dirtPaid, period }),
    [purchaseValue, incomeTaxPaid, dirtPaid, period],
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Help to Buy calculator">
        <p>
          Help to Buy refunds Income Tax and DIRT you paid in the four tax years before you apply, to
          help with the deposit on a new home. Enter the price and the tax you paid to see the most you
          could get. The limit is €35,000 for contracts signed from 7 October 2026.
        </p>
        <TrustStrip
          sources={[
            { label: 'Revenue', href: HOW_MUCH },
            { label: 'Revenue manual', href: TDM },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <div className="card grid gap-4 md:grid-cols-2">
        <CalculatorInput
          label="Purchase price of the new home"
          value={purchaseValue}
          onChange={setPurchaseValue}
          prefix="€"
          hint="For a self-build, use the approved valuation at the time of the mortgage. The price must be €500,000 or less."
        />
        <SelectField
          label="When you sign the contract"
          value={period}
          onChange={(v) => setPeriod(v === '23-jul-2020-to-6-oct-2026' ? '23-jul-2020-to-6-oct-2026' : 'from-7-oct-2026')}
          options={[
            { value: 'from-7-oct-2026', label: '7 October 2026 or later (limit €35,000)' },
            { value: '23-jul-2020-to-6-oct-2026', label: '23 July 2020 to 6 October 2026 (limit €30,000)' },
          ]}
          hint="For a self-build, use the date of the first mortgage drawdown instead."
        />
        <CalculatorInput
          label="Income Tax paid in the four years before you apply"
          value={incomeTaxPaid}
          onChange={setIncomeTaxPaid}
          prefix="€"
          hint="Add up all four years, for everyone who is buying. Not USC or PRSI. See your Revenue myAccount for the figures."
        />
        <CalculatorInput
          label="DIRT paid in the same four years"
          value={dirtPaid}
          onChange={setDirtPaid}
          prefix="€"
          hint="Deposit Interest Retention Tax on savings interest. Leave empty if none."
        />
      </div>

      <section aria-live="polite" className="card mt-6 space-y-3 text-sm text-ink">
        <h2 className="text-lg font-semibold">Your estimate</h2>
        {!r.eligibleByPrice ? (
          <p>
            {r.purchaseValue > HTB_MAX_PURCHASE_VALUE
              ? `A purchase price over ${euro0(HTB_MAX_PURCHASE_VALUE)} does not qualify for Help to Buy, so there is no refund.`
              : 'Enter the purchase price to see an estimate.'}
          </p>
        ) : (
          <>
            <p>Limit for your contract date: {euro0(r.cap)}</p>
            <p>
              10% of the price: {euro(r.tenPercent)}
            </p>
            <p>
              Income Tax and DIRT you paid: {euro(r.taxAndDirtPaid)}
            </p>
            {r.refund > 0 ? (
              <p>
                Counted from Income Tax first: {euro(r.fromIncomeTax)}, then DIRT: {euro(r.fromDirt)}
              </p>
            ) : null}
          </>
        )}
        <p className="font-serif text-2xl">Help to Buy you may get: {euro(r.refund)}</p>
        {r.limitedBy === 'tax-paid' ? (
          <p className="text-ink-muted">
            This is limited by the Income Tax and DIRT you paid. Paying more tax in the four years
            before you apply would raise it, up to the other limits.
          </p>
        ) : null}
        {r.limitedBy === 'ten-percent' ? (
          <p className="text-ink-muted">This is limited to 10% of the price.</p>
        ) : null}
        {r.limitedBy === 'cap' ? (
          <p className="text-ink-muted">This is limited by the {euro0(r.cap)} maximum per property.</p>
        ) : null}
        {r.eligibleByPrice && r.refund === 0 ? (
          <p className="text-ink-muted">With no Income Tax or DIRT paid, there is nothing to refund.</p>
        ) : null}
      </section>

      <section className="mt-10 space-y-4 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">How the figures are worked out</h2>
        <p>
          Revenue says you can claim the lesser of: the maximum for your contract date, 10% of the
          purchase value of a new home (or the approved valuation of a self-build), or the Income Tax and
          DIRT you paid for the four years before your application. Income Tax is counted first, then DIRT
          up to the limit. USC and PRSI are not counted. The maximum is per property, however many people
          buy it. See{' '}
          <a href={HOW_MUCH} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: how much can you claim
          </a>
          .
        </p>
        <p>
          Official example (Revenue manual, Example 13.1, written for the older €30,000 limit): Susan buys
          for €500,000 and chooses 2018 to 2021. She paid €15,900 Income Tax and €3,800 DIRT. The
          Income Tax is under the limit, so DIRT is added. Help to Buy due: €19,700. The calculator starts
          with these figures. Other manual examples are covered in the tests, including a €250,000 home
          giving €25,000 (10% of the price) and a €680,000 home that does not qualify.
        </p>
        <p>
          The higher €35,000 limit for contracts from 7 October 2026 is on the Revenue page above and was
          confirmed in a{' '}
          <a href={PQ} className={link} target="_blank" rel="noopener noreferrer">
            written answer from the Minister for Finance on 20 October 2026
          </a>
          .
        </p>
        <h2 className="text-xl font-semibold text-ink">Other conditions Revenue sets</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>You must be a first-time buyer, and everyone on the mortgage must be too (a guarantor need not be).</li>
          <li>The home must be a new build, or a self-build, that has never been lived in, bought from a qualifying contractor.</li>
          <li>You must take out a mortgage with a qualifying lender with a loan-to-value ratio of at least 70%.</li>
          <li>You must live in it as your main home for five years, and be tax compliant.</li>
          <li>The contract (or first mortgage drawdown for a self-build) must be in the qualifying period.</li>
        </ul>
        <p>
          See{' '}
          <a href={OVERVIEW} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: Help to Buy
          </a>{' '}
          and the{' '}
          <a href={TDM} className={link} target="_blank" rel="noopener noreferrer">
            Revenue manual (Part 15-01-46)
          </a>
          .
        </p>
        <h2 className="text-xl font-semibold text-ink">What this estimate does not cover</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Whether you meet the conditions above. This only does the money calculation.</li>
          <li>
            Contracts signed before 23 July 2020 (the original, lower rates) or after 31 December 2029.
          </li>
          <li>
            How Revenue splits tax between jointly assessed spouses or civil partners. Enter the combined
            tax for everyone who is buying.
          </li>
          <li>Which of the four years you choose, or refunds you have already claimed, which Revenue takes off.</li>
        </ul>
      </section>

      <RelatedCalculators current="help-to-buy" />
    </main>
  );
}
