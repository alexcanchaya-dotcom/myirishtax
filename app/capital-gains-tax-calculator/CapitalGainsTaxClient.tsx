'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { Faq, WebAppJsonLd, type FaqItem } from '@/components/Faq';
import { calculateCgt, CGT_ANNUAL_EXEMPTION, CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import { SaveCalculationButton } from '@/components/auth/SaveCalculationButton';

const HOW = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx';
const WHEN = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx';
const LOSS = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/if-you-make-a-loss.aspx';
const OVERVIEW = 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/index.aspx';
const TDM_LOSSES =
  'https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-19/19-02-05.pdf';
const FIN_RES =
  'https://www.oireachtas.ie/en/debates/debate/dail/2026-10-06/16/member-speech/Gerald-Nash.D.2011-03-09/';

const CGT_FAQ: FaqItem[] = [
  {
    q: 'When do I have to pay capital gains tax in Ireland?',
    a: 'It depends on when you sold. For disposals between 1 January and 30 November, pay by 15 December of the same year. For disposals in December, pay by 31 January of the next year. For 2026 that means 15 December 2026 and 31 January 2027 (Revenue).',
  },
  {
    q: 'What is the CGT rate in Ireland in 2026?',
    a: '33% for disposals up to 6 October 2026, and 31% for most disposals from 7 October 2026. The 31% is provisional: it was set by a Financial Resolution on 6 October 2026 and applies until the Finance (No. 2) Bill 2026 is enacted. If the Bill is not enacted, the rate would go back to 33% around 7 February 2027. The Bill was not law when we last checked the Oireachtas bill tracker on 13 December 2026.',
  },
  {
    q: 'How much of my gain is tax-free?',
    a: 'An individual has a personal exemption of €1,270 each year. If your chargeable gain for the year is less than that, you do not pay CGT.',
  },
  {
    q: 'Do I need to file a return if I owe no CGT?',
    a: 'Yes. If you disposed of an asset, you file a CGT return by 31 October of the year after the disposal, even if no tax is due because of reliefs or allowable losses (Revenue).',
  },
  {
    q: 'What is the date of sale if I sign a contract?',
    a: 'For a disposal under a written contract, the time of disposal is usually the date of the contract (Revenue). That date decides whether you pay by 15 December or 31 January.',
  },
  {
    q: 'Can a loss reduce my CGT?',
    a: 'An allowable loss can be deducted from chargeable gains in the same tax year. Unused losses can be carried forward to later years. Revenue also has rules for spouses and civil partners. See the Revenue page on losses linked above.',
  },
  {
    q: 'Is tax on ETFs and funds the same as CGT?',
    a: 'Usually not. Many funds and ETFs are taxed under exit tax instead: 38% from 1 January 2026, with a deemed disposal every 8 years. See the exit tax guide on this site.',
  },
];

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

export default function CapitalGainsTaxClient() {
  const dateId = useId();
  // Starts on Revenue's "How to calculate CGT" Example 1 (Mary), moved to a 2026 date to show the current rate.
  const [disposalDate, setDisposalDate] = useState('2026-11-20');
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
          The rate is 31% for disposals from 7 October 2026. That rate is provisional for now.
        </p>
        <TrustStrip
          sources={[
            { label: 'Revenue: how to calculate CGT', href: HOW },
            { label: 'Revenue: when to pay', href: WHEN },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <section aria-labelledby="cgt-dates-heading" className="card mb-6 text-sm text-ink">
        <h2 id="cgt-dates-heading" className="text-lg font-semibold">
          When is CGT due for 2026 sales?
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            Sold, gifted or transferred between 1 January and 30 November 2026: pay by{' '}
            <strong>15 December 2026</strong>. Revenue says late payment incurs interest.
          </li>
          <li>
            Sold, gifted or transferred in December 2026: pay by <strong>31 January 2027</strong>.
          </li>
        </ul>
        <p className="mt-3 text-ink-muted">
          The CGT return for 2026 is due by 31 October 2027, even if no tax is due. Source:{' '}
          <a href={WHEN} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: when and how to pay and file
          </a>
          . Read the{' '}
          <Link href="/cgt-payment-deadlines-ireland" className={link}>
            deadlines explained
          </Link>
          .
        </p>
      </section>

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
              Pay by <strong>{longDate(r.paymentDeadline)}</strong>. File your CGT return by{' '}
              <strong>{longDate(r.returnDeadline)}</strong>, even if no tax is due.
            </p>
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
                    Oireachtas bill tracker
                  </a>
                  : {CGT_BILL_STATUS.summary} It is not law yet.
                </p>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Flag-gated: renders nothing unless NEXT_PUBLIC_ACCOUNTS_ENABLED=true. Only for a supported result. */}
      {r.supported ? (
        <div className="mt-4">
          <SaveCalculationButton
            type="CGT"
            defaultName={`CGT disposal ${disposalDate}`}
            data={{
              inputs: {
                disposalDate,
                proceeds,
                acquisitionCost,
                enhancementExpenditure: enhancement,
                acquisitionCosts,
                disposalCosts,
                otherGains,
                otherLosses,
                lossesBroughtForward: lossesBf,
              },
              result: r,
            }}
          />
        </div>
      ) : null}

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
            31% for disposals from 7 October 2026. This is provisional under{' '}
            <a href={FIN_RES} className={link} target="_blank" rel="noopener noreferrer">
              Financial Resolution No. 3
            </a>{' '}
            until the Finance (No. 2) Bill 2026 is enacted. Revenue&apos;s own pages already show 31%.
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

      <Faq items={CGT_FAQ} />
      <WebAppJsonLd
        name="Irish capital gains tax calculator"
        path="/capital-gains-tax-calculator"
        description="Estimate Irish capital gains tax on a sale or gift, with the 2026 rate, the exemption and payment dates. Free to use, no account needed."
      />
      <RelatedCalculators current="capital-gains-tax" />
    </main>
  );
}
