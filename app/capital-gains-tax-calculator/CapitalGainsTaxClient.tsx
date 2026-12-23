'use client';

import Link from 'next/link';
import { useId, useMemo, useState, useSyncExternalStore } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { Faq, WebAppJsonLd } from '@/components/Faq';
import { CgtDatesBox } from '@/components/CgtDatesBox';
import { cgtSchedule, irishToday, janNovPaymentPassed } from '@/lib/cgtDeadlinePhase';
import { cgtCalculatorFaq } from '@/lib/cgtCalculatorFaq';
import { calculateCgt, CGT_ANNUAL_EXEMPTION, CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import {
  defaultDecember2026Date,
  formatCgtPaymentSummary,
  isDecember2026Date,
  resolveInitialDisposalDate,
} from '@/lib/cgtUrlState';
import { CgtProCta } from '@/components/paywall/CgtProCta';

const HOW = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx';
const WHEN = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx';
const LOSS = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/if-you-make-a-loss.aspx';
const OVERVIEW = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/index.aspx';
const TDM_LOSSES =
  'https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-19/19-02-05.pdf';
const FIN_RES =
  'https://www.oireachtas.ie/en/debates/debate/dail/2026-10-06/16/member-speech/Gerald-Nash.D.2011-03-09/';

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

const noSubscription = () => () => {};

/**
 * Today in Ireland. The server render uses the day the page was last (re)built, so search engines get the
 * right phase from the hourly revalidate; the browser then switches to the visitor's real Irish day.
 */
function useIrishToday(serverDay: string) {
  return useSyncExternalStore(noSubscription, () => irishToday(), () => serverDay);
}

export default function CapitalGainsTaxClient({
  serverDay,
  initialSearch,
}: {
  serverDay?: string;
  initialSearch?: string;
}) {
  const today = useIrishToday(serverDay ?? irishToday());
  const schedule = useMemo(() => cgtSchedule(today) ?? cgtSchedule(irishToday())!, [today]);
  const faqItems = useMemo(() => cgtCalculatorFaq(schedule), [schedule]);
  const dateId = useId();
  const browserSearch = useSyncExternalStore(
    noSubscription,
    () => (typeof window === 'undefined' ? '' : window.location.search),
    () => initialSearch ?? '',
  );
  const effectiveSearch = initialSearch ?? browserSearch;
  // Starts on Revenue's "How to calculate CGT" Example 1 (Mary), moved to a 2026 date, or on a URL preset (e.g. ?period=december-2026).
  const [editedDisposalDate, setEditedDisposalDate] = useState<string | null>(null);
  const disposalDate =
    editedDisposalDate ?? resolveInitialDisposalDate(effectiveSearch, today).disposalDate;
  const setDisposalDate = (next: string) => setEditedDisposalDate(next);
  const [summaryStatus, setSummaryStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [proceeds, setProceeds] = useState(380_000);
  const [acquisitionCost, setAcquisitionCost] = useState(130_000);
  const [enhancement, setEnhancement] = useState(0);
  const [acquisitionCosts, setAcquisitionCosts] = useState(300);
  const [disposalCosts, setDisposalCosts] = useState(6_390);
  const [otherGains, setOtherGains] = useState(0);
  const [otherLosses, setOtherLosses] = useState(0);
  const [lossesBf, setLossesBf] = useState(0);

  const r = useMemo(
    () =>
      calculateCgt({
        disposalDate,
        proceeds,
        acquisitionCost,
        enhancementExpenditure: enhancement,
        acquisitionCosts,
        disposalCosts,
        otherGains,
        otherLosses,
        lossesBroughtForward: lossesBf,
      }),
    [disposalDate, proceeds, acquisitionCost, enhancement, acquisitionCosts, disposalCosts, otherGains, otherLosses, lossesBf],
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Irish capital gains tax (CGT) calculator, 2026">
        <p>
          Capital gains tax (CGT) is charged on the profit when you sell or give away an asset, such as
          shares or a property. Enter the date and the figures to estimate the tax, and see when to pay it.
          The rate is 31% for disposals from 7 October 2026. It is law under the Finance (No. 2) Act 2026, signed on 22 December 2026.
        </p>
        <TrustStrip
          checkedDate={CGT_BILL_STATUS.checkedOn}
          sources={[
            { label: 'Revenue: how to calculate CGT', href: HOW },
            { label: 'Revenue: when to pay', href: WHEN },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <CgtDatesBox schedule={schedule} />

      <div className="card grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-sm font-medium text-ink">
          <label htmlFor={dateId}>Date of disposal</label>
          <input
            id={dateId}
            type="date"
            className="field-control"
            value={disposalDate}
            min="2012-12-06"
            onChange={(e) => setDisposalDate(e.target.value)}
            aria-describedby={`${dateId}-hint`}
          />
          <p id={`${dateId}-hint`} className="text-xs font-normal leading-snug text-ink-muted">
            For a sale under a written contract, this is usually the date of the contract, not completion.
          </p>
          {isDecember2026Date(disposalDate) ? (
            <p className="text-xs font-normal text-brand-700">
              December 2026 disposal window selected: pay by 31 January 2027 (a Sunday — aim for Friday 29 January 2027).
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setDisposalDate(defaultDecember2026Date(today))}
              className="mt-1 self-start rounded-md border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-brand-50 print:hidden"
            >
              Sold in December 2026? Set date (due 31 Jan 2027)
            </button>
          )}
        </div>
        <CalculatorInput
          label="Sale price (or market value)"
          value={proceeds}
          onChange={setProceeds}
          prefix="€"
          hint="Use the market value for a gift to someone other than your spouse or civil partner, or a sale for less than it was worth to help the buyer."
        />
        <CalculatorInput
          label="What you paid for it"
          value={acquisitionCost}
          onChange={setAcquisitionCost}
          prefix="€"
          hint="For an inherited asset, Revenue uses the market value at the date of death."
        />
        <CalculatorInput
          label="Money spent improving it (enhancement)"
          value={enhancement}
          onChange={setEnhancement}
          prefix="€"
          hint="Only spending that added value to the asset. Leave empty if none."
        />
        <CalculatorInput
          label="Costs of buying it"
          value={acquisitionCosts}
          onChange={setAcquisitionCosts}
          prefix="€"
          hint="For example solicitor fees when you bought."
        />
        <CalculatorInput
          label="Costs of selling it"
          value={disposalCosts}
          onChange={setDisposalCosts}
          prefix="€"
          hint="For example auctioneer and solicitor fees when you sold."
        />
        <CalculatorInput
          label="Other gains in the same tax year"
          value={otherGains}
          onChange={setOtherGains}
          prefix="€"
          hint="Chargeable gains from other disposals this year. All gains are taxed at the rate for the date above."
        />
        <CalculatorInput
          label="Other losses in the same tax year"
          value={otherLosses}
          onChange={setOtherLosses}
          prefix="€"
          hint="Allowable losses on other disposals this year."
        />
        <CalculatorInput
          label="Losses carried forward from earlier years"
          value={lossesBf}
          onChange={setLossesBf}
          prefix="€"
          hint="Unused allowable losses from earlier years. They come off before the exemption."
        />
      </div>

      <section aria-live="polite" className="card mt-6 space-y-3 text-sm text-ink">
        <h2 className="text-lg font-semibold">Your estimate</h2>
        {!r.supported ? (
          <p>
            {r.reason === 'bad-date'
              ? 'Enter the date of disposal to see an estimate.'
              : 'This calculator covers disposals from 6 December 2012. Revenue lists different rates for earlier dates.'}
          </p>
        ) : (
          <>
            <p>
              {r.thisGain >= 0 ? 'Gain on this disposal' : 'Loss on this disposal'}: {euro(Math.abs(r.thisGain))}
            </p>
            <p>Gains for the year: {euro(r.aggregateGains)}</p>
            {r.currentYearLosses > 0 ? <p>Less losses this year: {euro(r.currentYearLosses)}</p> : null}
            {r.broughtForwardUsed > 0 ? (
              <p>Less losses from earlier years: {euro(r.broughtForwardUsed)}</p>
            ) : null}
            <p>
              Less your personal exemption: {euro(r.exemptionUsed)} (up to {euro(CGT_ANNUAL_EXEMPTION)})
            </p>
            <p>Taxable gain: {euro(r.taxableGain)}</p>
            <p>Rate: {Math.round(r.rate * 100)}%</p>
            <p className="font-serif text-2xl">Capital gains tax: {euro(r.cgtDue)}</p>
            {r.lossesCarriedForward > 0 ? (
              <p className="text-ink-muted">Losses to carry forward to later years: {euro(r.lossesCarriedForward)}</p>
            ) : null}
            <p>
              {janNovPaymentPassed(disposalDate, today) ? (
                <>
                  The payment date, <strong>{longDate(r.paymentDeadline)}</strong>, has passed. Pay as soon as
                  possible. Revenue says: &ldquo;A late payment will incur an interest charge&rdquo;.{' '}
                </>
              ) : (
                <>
                  Pay by <strong>{longDate(r.paymentDeadline)}</strong>.{' '}
                </>
              )}
              {r.paymentDeadline === '2027-01-31' ? (
                <>
                  (31 January 2027 is a Sunday — aim to pay by <strong>Friday 29 January 2027</strong> via ROS or
                  myAccount.){' '}
                </>
              ) : null}
              File your CGT return by{' '}
              <strong>{longDate(r.returnDeadline)}</strong>, even if no tax is due.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 print:hidden">
              <button
                type="button"
                className="btn-quiet"
                onClick={async () => {
                  const text = formatCgtPaymentSummary({ disposalDate, today, result: r });
                  try {
                    await navigator.clipboard.writeText(text);
                    setSummaryStatus('copied');
                  } catch {
                    setSummaryStatus('failed');
                  }
                  window.setTimeout(() => setSummaryStatus('idle'), 2500);
                }}
              >
                Copy payment summary
              </button>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => window.print()}
              >
                Print summary
              </button>
              <span className="text-xs text-ink-muted" aria-live="polite">
                {summaryStatus === 'copied'
                  ? 'Payment summary copied'
                  : summaryStatus === 'failed'
                    ? 'Could not copy automatically — use Print summary instead'
                    : ''}
              </span>
            </div>
            {r.provisional ? (
              <div className="rounded-md border border-line p-3">
                <p className="font-medium">The 31% rate is provisional</p>
                <p>
                  The cut from 33% to 31% for disposals on or after 7 October 2026 was made by Financial
                  Resolution No. 3 on 6 October 2026. It applies now, but only until the Finance (No. 2) Bill
                  2026 is enacted. If the Bill is not enacted, the rate goes back to 33% (around 7 February
                  2027).{' '}
                  {r.cgtDueAt33 !== null ? `At 33% your tax on these figures would be ${euro(r.cgtDueAt33)}.` : null}
                </p>
                <p className="mt-2">
                  Bill status, checked {CGT_BILL_STATUS.checkedOn} on the{' '}
                  <a href={CGT_BILL_STATUS.source} className={link} target="_blank" rel="noopener noreferrer">
                    President of Ireland 2026 legislation list
                  </a>
                  : {CGT_BILL_STATUS.summary}
                </p>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Hidden unless NEXT_PUBLIC_STRIPE_ENABLED=true. */}
      <CgtProCta />

      <section className="mt-10 space-y-4 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">How the tax is worked out</h2>
        <p>
          Revenue taxes the chargeable gain, not the whole price. That is the sale price (or market value),
          less what you paid and allowable expenses: money you spent that added value, and costs such as
          solicitor and auctioneer fees when you bought and sold. For the year, you add your gains, take off
          the year&apos;s allowable losses, then losses carried forward from earlier years, then your personal
          exemption of {euro(CGT_ANNUAL_EXEMPTION)}. What is left is multiplied by the rate. The exemption is for each person,
          so a spouse&apos;s unused exemption cannot be used by you. See{' '}
          <a href={HOW} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: how to calculate CGT
          </a>
          ,{' '}
          <a href={LOSS} className={link} target="_blank" rel="noopener noreferrer">
            if you make a loss
          </a>{' '}
          and the Revenue manual on{' '}
          <a href={TDM_LOSSES} className={link} target="_blank" rel="noopener noreferrer">
            allowable losses (Part 19-02-05)
          </a>
          .
        </p>
        <p>
          Official example (Revenue, Example 1): Mary sells a house for €380,000 in 2025. She paid €130,000
          and €300 in solicitor fees, and paid €5,280 auctioneer and €1,110 solicitor fees to sell. The gain
          is €243,310, less the €1,270 exemption is €242,040, and at 33% the tax is €79,873.20. The
          calculator starts with these figures, with a 2026 date so you see the current rate. Revenue&apos;s
          other examples are covered in the tests: a gift of a painting, and the loss examples in the
          manual.
        </p>
        <h2 className="text-xl font-semibold text-ink">Rate and dates</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>33% for disposals from 6 December 2012 to 6 October 2026.</li>
          <li>
            31% for disposals from 7 October 2026, introduced by{' '}
            <a href={FIN_RES} className={link} target="_blank" rel="noopener noreferrer">
              Financial Resolution No. 3
            </a>{' '}
            and enacted by the Finance (No. 2) Act 2026 (No. 46 of 2026), signed into law on 22 December 2026. Revenue&apos;s own pages show 31%.
          </li>
          <li>
            Pay by 15 December for disposals from 1 January to 30 November. Pay by 31 January of the next
            year for disposals in December. See{' '}
            <a href={WHEN} className={link} target="_blank" rel="noopener noreferrer">
              Revenue: when and how to pay and file
            </a>
            .
          </li>
          <li>File your CGT return by 31 October of the year after the disposal.</li>
        </ul>
        <h2 className="text-xl font-semibold text-ink">What this estimate does not cover</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Assets owned before 2003 (indexation relief) or bought before 6 April 1974.</li>
          <li>Development land (33%), foreign life policies and foreign investment products (40%), and venture capital funds.</li>
          <li>Reliefs such as principal private residence relief and entrepreneur relief.</li>
          <li>Transfers between spouses or civil partners, and sharing losses between them.</li>
          <li>Foreign tax credits, and non-residents.</li>
          <li>Gains at both rates in one tax year. Every gain here is taxed at the rate for your disposal date.</li>
          <li>
            Funds and most ETFs, which pay exit tax instead. See the{' '}
            <Link href="/exit-tax-ireland" className={link}>
              exit tax guide
            </Link>
            .
          </li>
        </ul>
        <p>
          More from Revenue:{' '}
          <a href={OVERVIEW} className={link} target="_blank" rel="noopener noreferrer">
            Capital Gains Tax on the disposal of an asset
          </a>
          .
        </p>
      </section>

      <Faq items={faqItems} />
      <WebAppJsonLd
        name="Irish capital gains tax calculator"
        path="/capital-gains-tax-calculator"
        description="Estimate Irish capital gains tax on a sale or gift, with the 2026 rate, the exemption and payment dates. Free to use, no account needed."
      />
      <RelatedCalculators current="capital-gains-tax" />
    </main>
  );
}
