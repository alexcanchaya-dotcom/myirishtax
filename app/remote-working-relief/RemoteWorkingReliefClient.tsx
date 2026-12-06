'use client';

import { useMemo, useState } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { SelectField } from '@/components/SelectField';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import {
  calculateRemoteWorkingRelief,
  REMOTE_WORKING_DAILY_ALLOWANCE,
} from '@/lib/remoteWorkingRelief';

const CALCULATE =
  'https://www.revenue.ie/en/jobs-and-pensions/eworking/calculate-allowable-remote-working-costs.aspx';
const ALLOWANCE = 'https://www.revenue.ie/en/jobs-and-pensions/eworking/allowance-paid.aspx';
const HOW_TO_CLAIM = 'https://www.revenue.ie/en/jobs-and-pensions/eworking/how-to-claim.aspx';
const COSTS = 'https://www.revenue.ie/en/jobs-and-pensions/eworking/what-costs-can-you-claim-for.aspx';
const TDM =
  'https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-05/05-02-13.pdf';

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function RemoteWorkingReliefClient() {
  const [bills, setBills] = useState(1890);
  const [remoteDays, setRemoteDays] = useState(50);
  const [employerPaid, setEmployerPaid] = useState(0);
  const [taxRate, setTaxRate] = useState<'0.2' | '0.4'>('0.4');

  const r = useMemo(
    () =>
      calculateRemoteWorkingRelief({
        bills,
        remoteDays,
        employerPaid,
        taxRate: taxRate === '0.2' ? 0.2 : 0.4,
      }),
    [bills, remoteDays, employerPaid, taxRate],
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Working from home tax relief">
        <p>
          Estimate Remote Working Relief on the electricity, heating and broadband you paid, and see
          how much your employer may pay tax-free (€{REMOTE_WORKING_DAILY_ALLOWANCE.toFixed(2)} a
          day). The relief reduces income tax only, not USC or PRSI.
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
          label="Electricity, heating and broadband bills (your share for the year)"
          value={bills}
          onChange={setBills}
          prefix="€"
          hint="If you share the bills, enter only what you paid."
        />
        <CalculatorInput
          label="Days you worked from home"
          value={remoteDays}
          onChange={setRemoteDays}
          inputMode="numeric"
          hint="Do not count weekends, public holidays or annual leave unless you had to work those days. Do not count work brought home in the evening."
        />
        <CalculatorInput
          label="Remote-working payment from your employer"
          value={employerPaid}
          onChange={setEmployerPaid}
          prefix="€"
          hint="Leave empty if your employer does not pay a working-from-home allowance. Any amount they paid is taken off the claim."
        />
        <SelectField
          label="Your highest income-tax rate"
          value={taxRate}
          onChange={(v) => setTaxRate(v === '0.2' ? '0.2' : '0.4')}
          options={[
            { value: '0.4', label: '40% (higher rate)' },
            { value: '0.2', label: '20% (standard rate)' },
          ]}
          hint="Relief is given at this rate, as in Revenue's examples. It does not reduce USC or PRSI."
        />
      </div>

      <section aria-live="polite" className="card mt-6 space-y-3 text-sm text-ink">
        <h2 className="text-lg font-semibold">Your estimate</h2>
        {r.daysCapped ? (
          <p>
            This estimate uses 365 days, the number of days in 2026. Extra days are left out. Revenue
            also says not to count weekends, public holidays or annual leave unless you had to work
            those days.
          </p>
        ) : null}
        <p>Bills counted for those days: {euro(r.apportionedBills)}</p>
        {r.employerPaid > 0 ? (
          <p>
            After deducting the employer payment of {euro(r.employerPaid)}: {euro(r.afterEmployer)}
          </p>
        ) : null}
        {r.employerPaid > 0 && r.afterEmployer === 0 ? (
          <p>
            The employer payment is at least the bills counted for those days, so there is no Remote
            Working Relief to claim.
          </p>
        ) : null}
        <p>Allowable cost (30%): {euro(r.allowableCost)}</p>
        <p className="font-serif text-2xl">
          Income tax you may get back{taxRate === '0.2' ? ' (at 20%)' : ' (at 40%)'}: {euro(r.taxRelief)}
        </p>
        <p className="text-ink-muted">
          Your employer may pay up to {euro(r.taxFreeEmployerAllowance)} tax-free for these{' '}
          {r.remoteDays} days ({euro(REMOTE_WORKING_DAILY_ALLOWANCE)} × each day).
        </p>
        {r.employerTaxableExcess > 0 ? (
          <p>
            Any employer payment above that, {euro(r.employerTaxableExcess)} here, is taxable.
          </p>
        ) : null}
      </section>

      <section className="mt-10 space-y-4 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">How the figures are worked out</h2>
        <p>
          Revenue&apos;s formula is ((A × B) ÷ C − D) × 30%, where A is your electricity, heating and
          broadband bills, B is your remote-working days, C is the number of days in the year (365
          in 2026) and D is any remote-working payment from your employer. The result is the
          allowable cost. The tax back is that amount times your highest income-tax rate.
        </p>
        <p>
          Official example (Revenue, Jane, 2023): bills €1,890, 50 days, no employer payment,
          higher-rate taxpayer. Allowable cost €77.67, tax back €31.07. The calculator uses the same
          formula; it starts with those figures so you can change them.
        </p>
        <h2 className="text-xl font-semibold text-ink">What you can and cannot include</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Only electricity, heating and broadband, and only the days you were required to work
            from home.{' '}
            <a href={COSTS} className={link} target="_blank" rel="noopener noreferrer">
              Revenue: what costs you can claim
            </a>
            .
          </li>
          <li>Laptops, furniture and other equipment you bought yourself are not allowable.</li>
          <li>
            There must be an arrangement that you work from home, and you must do substantial
            duties there for substantial periods. Bringing work home in the evening does not count.
          </li>
        </ul>
        <h2 className="text-xl font-semibold text-ink">How to claim</h2>
        <p>
          You can claim during the year or after the year ends in Revenue myAccount. See{' '}
          <a href={HOW_TO_CLAIM} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: how to claim Remote Working Relief
          </a>
          . The employer daily payment is explained on{' '}
          <a href={ALLOWANCE} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: allowance paid by your employer
          </a>
          .
        </p>
      </section>

      <RelatedCalculators current="remote-working" />
    </main>
  );
}
