'use client';

import { useMemo, useState } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { SelectField } from '@/components/SelectField';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import {
  BIK_TAX_YEAR,
  EV_OMV_REDUCTION_2026,
  TEMPORARY_OMV_REDUCTION_2026,
  calculateCompanyCarBik,
} from '@/lib/companyCarBik';

const CALCULATE =
  'https://www.revenue.ie/en/employing-people/benefit-in-kind-for-employers/private-use-company-cars/calculate-value-benefit.aspx';
const EXEMPTIONS =
  'https://www.revenue.ie/en/employing-people/benefit-in-kind-for-employers/private-use-company-cars/exemptions.aspx';
const TDM =
  'https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-05/05-01-01b.pdf';

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (n: number) => `${(n * 100).toLocaleString('en-IE', { maximumFractionDigits: 2 })}%`;

export default function CompanyCarBikClient() {
  // Revenue Example 6 (2026 electric car) so the official figures can be checked on sight.
  const [omv, setOmv] = useState(55_000);
  const [discountPct, setDiscountPct] = useState(0);
  const [co2, setCo2] = useState(0);
  const [businessKm, setBusinessKm] = useState(23_000);
  const [isElectric, setIsElectric] = useState<'yes' | 'no'>('yes');
  const [runningContribution, setRunningContribution] = useState(600);
  const [purchaseContribution, setPurchaseContribution] = useState(0);
  const [taxRate, setTaxRate] = useState<'0.2' | '0.4'>('0.4');

  const r = useMemo(
    () =>
      calculateCompanyCarBik({
        omv,
        purchaseDiscountPct: discountPct,
        co2,
        businessKm,
        isElectric: isElectric === 'yes',
        runningContribution,
        purchaseContribution,
        taxRate: taxRate === '0.2' ? 0.2 : 0.4,
      }),
    [omv, discountPct, co2, businessKm, isElectric, runningContribution, purchaseContribution, taxRate],
  );

  const electricIgnored = isElectric === 'yes' && r.co2 > 0;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Company car Benefit in Kind">
        <p>
          Estimate the taxable Benefit in Kind on an employer-provided car for {BIK_TAX_YEAR}, from
          the car&apos;s Original Market Value, CO2 emissions and annual business kilometres. The
          amount is added to your pay for Income Tax, USC and PRSI.
        </p>
        <TrustStrip
          sources={[
            { label: 'Revenue', href: CALCULATE },
            { label: 'Revenue manual', href: TDM },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <div className="card grid gap-4 md:grid-cols-2">
        <CalculatorInput
          label="Original Market Value"
          value={omv}
          onChange={setOmv}
          prefix="€"
          hint="The Irish list price when the car was first registered, including VAT and VRT. Use this even if the car was bought second-hand."
        />
        <CalculatorInput
          label="Discount you got when the car was bought (%)"
          value={discountPct}
          onChange={setDiscountPct}
          hint="Optional. Revenue allows the Original Market Value to be cut by the discount an ordinary customer would get, usually no more than 10%. For an imported car, use the Irish value on the date of first registration. Leave empty for no discount."
        />
        <CalculatorInput
          label="CO2 emissions"
          value={co2}
          onChange={setCo2}
          inputMode="numeric"
          hint="Grams per kilometre from the car's official figures. 0 g/km is category A1."
        />
        <CalculatorInput
          label="Annual business kilometres"
          value={businessKm}
          onChange={setBusinessKm}
          inputMode="numeric"
          hint="Business kilometres only, usually not the commute between home and your normal place of work. Ask your employer if you are unsure."
        />
        <SelectField
          label="Pure electric car (not a hybrid)"
          value={isElectric}
          onChange={(v) => setIsElectric(v === 'yes' ? 'yes' : 'no')}
          options={[
            { value: 'yes', label: 'Yes — electricity only' },
            { value: 'no', label: 'No' },
          ]}
          hint="Hybrids do not get the electric-car reduction, even if their CO2 is low."
        />
        <CalculatorInput
          label="What you pay your employer towards running costs (year)"
          value={runningContribution}
          onChange={setRunningContribution}
          prefix="€"
          hint="Only amounts you pay directly to your employer. Leave empty if you pay nothing."
        />
        <CalculatorInput
          label="Lump sum you paid towards buying the car (first year)"
          value={purchaseContribution}
          onChange={setPurchaseContribution}
          prefix="€"
          hint="Deducted in the first year only. Leave empty if you did not contribute to the purchase."
        />
        <SelectField
          label="Your highest income-tax rate"
          value={taxRate}
          onChange={(v) => setTaxRate(v === '0.2' ? '0.2' : '0.4')}
          options={[
            { value: '0.4', label: '40% (higher rate)' },
            { value: '0.2', label: '20% (standard rate)' },
          ]}
          hint="Used only to estimate extra income tax. USC and PRSI also apply on the notional pay."
        />
      </div>

      <section aria-live="polite" className="card mt-6 space-y-3 text-sm text-ink">
        <h2 className="text-lg font-semibold">Your estimate</h2>
        <p>
          Category {r.category} at {pct(r.rate)} of reduced Original Market Value, based on{' '}
          {r.businessKm.toLocaleString('en-IE')} business kilometres.
        </p>
        {electricIgnored ? (
          <p>
            The electric-car reduction is not applied, because hybrids and other cars above 0 g/km
            do not qualify.
          </p>
        ) : null}
        {r.discountPct > 0 ? (
          <p>
            Original Market Value after the {r.discountPct}% purchase discount: {euro(r.omv)} (from{' '}
            {euro(r.omvEntered)}).
            {r.discountPct > 10
              ? ' Revenue says the discount is usually no more than 10%. A higher discount is allowed only where an ordinary retail customer could get it.'
              : ''}
          </p>
        ) : null}
        <p>
          Original Market Value after reductions: {euro(r.reducedOmv)}
          {r.temporaryReduction > 0 || r.evReduction > 0
            ? ` (${euro(r.omv)} less ${euro(r.temporaryReduction)} temporary reduction${
                r.evReduction > 0 ? ` and ${euro(r.evReduction)} electric-car reduction` : ''
              })`
            : r.category === 'E'
              ? ' (no temporary reduction for category E)'
              : ''}
          .
        </p>
        <p>Cash equivalent: {euro(r.cashEquivalent)}</p>
        {r.runningContribution > 0 || r.purchaseContribution > 0 ? (
          <p>
            After deducting contributions of{' '}
            {euro(r.runningContribution + r.purchaseContribution)}: {euro(r.notionalPay)}
          </p>
        ) : null}
        <p className="font-serif text-2xl">Taxable Benefit in Kind: {euro(r.notionalPay)}</p>
        <p className="text-ink-muted">
          That is {euro(r.monthly)} a month, or {euro(r.weekly)} a week, added to your pay.
        </p>
        {r.notionalPay === 0 ? (
          <p>
            There is no Benefit in Kind to tax on these figures. If the reductions take Original
            Market Value to nil, Revenue says no charge arises.
          </p>
        ) : (
          <p>
            Estimated extra income tax{taxRate === '0.2' ? ' (at 20%)' : ' (at 40%)'}:{' '}
            {euro(r.estimatedIncomeTax)}. USC and PRSI also apply on this notional pay.
          </p>
        )}
      </section>

      <section className="mt-10 space-y-4 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">How the figures are worked out</h2>
        <p>
          For {BIK_TAX_YEAR}, Revenue works out the cash equivalent by taking the Original Market
          Value, deducting the reductions that apply, and multiplying by a percentage that depends
          on the car&apos;s CO2 category and your annual business kilometres. Anything you pay your
          employer towards running costs, and a first-year lump sum towards the purchase, is then
          taken off. The result is notional pay, added to your wages for Income Tax, USC and PRSI.
        </p>
        <p>
          Official example (Revenue, 2026, electric car): Original Market Value €55,000, 0 g/km
          (category A1), 23,000 business kilometres, €600 paid to the employer for the year. The
          Original Market Value is reduced by €10,000 plus the €20,000 electric-car reduction to
          €25,000, then 15% gives a cash equivalent of €3,750, and €3,150 of notional pay after the
          contribution. The calculator starts with those figures so you can change them.
        </p>
        <p>
          For {BIK_TAX_YEAR} the temporary Original Market Value reduction is{' '}
          {euro(TEMPORARY_OMV_REDUCTION_2026)} for categories A1, A, B, C and D. It does not apply
          to category E. A pure electric car also gets {euro(EV_OMV_REDUCTION_2026)}. See{' '}
          <a href={EXEMPTIONS} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: exemptions and reductions
          </a>
          .
        </p>
        <h2 className="text-xl font-semibold text-ink">What this estimate does not cover</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Vans, which use a different rule, and pool cars, which can be exempt.</li>
          <li>
            A car that is available for only part of the year. This estimate assumes it is available
            for the whole of {BIK_TAX_YEAR}.
          </li>
          <li>
            Later years, when the temporary Original Market Value reduction tapers. The figures here
            are for {BIK_TAX_YEAR} only.
          </li>
        </ul>
        <h2 className="text-xl font-semibold text-ink">Sources</h2>
        <p>
          The formula, categories, percentages and worked examples are from{' '}
          <a href={CALCULATE} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: how to calculate the taxable benefit
          </a>
          , published 19 January 2026, and Tax and Duty Manual Part 05-01-01b.
        </p>
      </section>

      <RelatedCalculators current="company-car-bik" />
    </main>
  );
}
