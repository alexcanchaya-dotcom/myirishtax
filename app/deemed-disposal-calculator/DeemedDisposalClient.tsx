'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalculatorInput } from '@/components/CalculatorInput';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { projectDeemedDisposal } from '@/lib/deemedDisposal';

const EBRIEF_016 = 'https://www.revenue.ie/en/tax-professionals/ebrief/2026/no-0162026.aspx';
const TDM_27_01A_02 =
  'https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-27/27-01a-02-20210906132652.pdf';
const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) => `€${Math.round(n).toLocaleString('en-IE')}`;

export default function DeemedDisposalClient() {
  const [invested, setInvested] = useState(20000);
  const [growth, setGrowth] = useState(5);
  const [years, setYears] = useState(20);
  const r = useMemo(() => projectDeemedDisposal(invested, growth, years), [invested, growth, years]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Deemed disposal calculator">
        <p>
          Irish funds and many EU ETFs are taxed as if you sold them every 8 years. See the exit tax due at each 8th
          anniversary and what is left when you sell. Uses the 38% rate in force now.
        </p>
        <TrustStrip sources={[{ label: 'Revenue', href: EBRIEF_016 }, { label: 'Revenue manual', href: TDM_27_01A_02 }]} />
        <TaxDisclaimer />
      </PageHeader>

      <div className="card grid gap-4 md:grid-cols-3">
        <CalculatorInput label="Amount invested" value={invested} onChange={setInvested} prefix="€" />
        <CalculatorInput label="Growth a year (%)" value={growth} onChange={setGrowth} hint="Your own assumption. Not a forecast." />
        <CalculatorInput label="Years you hold it" value={years} onChange={setYears} inputMode="numeric" />
      </div>

      <section className="card mt-6 overflow-x-auto">
        <h2 className="text-lg font-semibold text-ink">Each 8th anniversary</h2>
        {r.events.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No deemed disposal before you sell.</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-ink-muted">
                <th className="py-2">Year</th><th className="py-2 text-right">Value</th><th className="py-2 text-right">Gain taxed</th><th className="py-2 text-right">Tax (38%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {r.events.map((e) => (
                <tr key={e.year}>
                  <td className="py-2">{e.year}</td>
                  <td className="py-2 text-right tabular-nums">{euro(e.value)}</td>
                  <td className="py-2 text-right tabular-nums">{euro(e.gain)}</td>
                  <td className="py-2 text-right tabular-nums">{euro(e.tax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card mt-6 space-y-2 text-sm text-ink">
        <h2 className="text-lg font-semibold">When you sell in year {Math.floor(years) || 0}</h2>
        <p>Value: {euro(r.finalValue)} · total gain {euro(r.totalGain)}</p>
        <p>Exit tax on the whole gain: {euro(r.taxOnSale)}, less {euro(r.deemedTaxPaid)} already paid on deemed disposals.</p>
        <p>Tax still due at sale: <strong>{euro(r.taxDueAtSale)}</strong></p>
        {r.possibleRefund > 0 ? <p>You may be able to claim back {euro(r.possibleRefund)} from Revenue.</p> : null}
        <p className="font-serif text-2xl">After all exit tax: {euro(r.afterTax)}</p>
      </section>

      <section className="mt-8 space-y-3 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">What this assumes</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Exit tax at 38%, the rate for individuals since 1 January 2026. A cut to 35% is proposed in the Finance (No. 2) Bill 2026 but is not law yet, so it is not used here. See the <Link href="/exit-tax-ireland" className={link}>exit tax guide</Link>.</li>
          <li>Steady growth each year, no extra contributions, no dividends, and deemed-disposal tax paid from other money.</li>
          <li>Losses cannot be offset against exit tax, and the CGT annual exemption does not apply.</li>
        </ul>
      </section>

      <RelatedCalculators current="deemed-disposal" />
    </main>
  );
}
