import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { Faq, WebAppJsonLd } from '@/components/Faq';
import { SponsoredPartnerSlot } from '@/components/SponsoredPartnerSlot';
import { IRISH_SIA_RULES } from '@/lib/irishIsa';
import { IRISH_ISA_FAQ } from '@/lib/irishIsaFaq';
import { pageMeta } from '@/lib/pageMeta';
import IrishIsaCalculator from './IrishIsaCalculator';

const PAGE_PATH = '/savings-and-investment-account-ireland';
const PAGE_TITLE =
  'Irish ISA / Savings & Investment Account (SIA) 2027: rules & calculator | MyIrishTax';
const PAGE_DESC =
  'Ireland’s new Investment Account (Irish ISA / SIA) under Finance (No. 2) Bill 2026: €12,000/yr cap, €50,000 tax-free threshold, 1% annual tax above €50,000, launching 1 July 2027. Compare vs ETF exit tax and CGT. Not advice.';

export const metadata = pageMeta({
  title: PAGE_TITLE,
  description: PAGE_DESC,
  path: PAGE_PATH,
});

const h2 = 'text-xl font-semibold text-ink';
const list = 'mt-3 list-disc space-y-2 pl-5';
const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';

const GOV_ROADMAP =
  'https://www.gov.ie/en/department-of-finance/press-releases/t%C3%A1naiste-simon-harris-and-minister-of-state-robert-troy-publish-roadmap-for-the-taxation-of-retail-investment/';
const GOV_FINANCE_BILL =
  'https://www.gov.ie/en/department-of-finance/press-releases/department-of-finance-publishes-finance-bill-no2-2026/';
const OIREACHTAS_BILL_98 = 'https://www.oireachtas.ie/en/bills/bill/2026/98/';
const OIREACHTAS_PQ_DEC_2026 = 'https://www.oireachtas.ie/en/debates/question/2026-12-03/73/';

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://myirishtax.com/' },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Savings & Investment Account (Irish ISA)',
      item: `https://myirishtax.com${PAGE_PATH}`,
    },
  ],
};

export default function SavingsAndInvestmentAccountIrelandPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Ireland’s new Investment Account (Irish ISA / SIA)">
        <TrustStrip
          kind="guide"
          sources={[
            { label: 'gov.ie (Finance Bill)', href: GOV_FINANCE_BILL },
            { label: 'gov.ie (Roadmap)', href: GOV_ROADMAP },
            { label: 'Oireachtas (Bill 98/2026)', href: OIREACHTAS_BILL_98 },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <div className="space-y-10 text-base leading-relaxed text-ink-muted">
        <section>
          <p className="text-ink">
            Ireland is introducing a new retail <strong>Investment Account</strong> — widely called
            the <strong>Irish ISA</strong> or <strong>Savings and Investment Account (SIA)</strong>{' '}
            — designed to let Irish residents invest in shares, bonds and ETFs without dealing with
            the 8-year deemed disposal rule or filing self-assessment tax returns on gains inside
            the account.
          </p>

          <div
            data-testid="sia-status-banner"
            className="mt-4 rounded-xl border border-line bg-white p-4 text-ink"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
              Official legislative status as of {IRISH_SIA_RULES.statusAsOf}
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              <li>
                <strong>Not yet open (launches {IRISH_SIA_RULES.launchDate}):</strong> Legislated in{' '}
                <strong>{IRISH_SIA_RULES.billName}</strong> following the 31 August 2026 Department
                of Finance Roadmap and Budget 2027 (6 October 2026).
              </li>
              <li>
                <strong>Oireachtas stage:</strong> Passed Dáil Éireann (25 November 2026) and
                completed Seanad Éireann Fourth Stage (8 December 2026). Seanad Fifth Stage and
                Presidential signature are required before it becomes law.
              </li>
              <li>
                <strong>Enacted rules today (until 1 July 2027):</strong> Outside the new account,
                Irish-domiciled and EU ETFs remain subject to 38% exit tax in 2026 (35% from 1
                January 2027 under the Bill) plus 8-year deemed disposal; direct shares are subject
                to CGT (31% from 7 October 2026 under the Bill / 33% previously) with a €1,270
                annual exemption; bank deposit interest is subject to 33% DIRT.
              </li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className={h2}>Key rules announced in Finance (No. 2) Bill 2026</h2>
          <p className="mt-2 text-sm">
            The parameters below come from the Department of Finance press release on Finance (No.
            2) Bill 2026 (19 October 2026) and Dáil PQ 73 (3 December 2026). They are{' '}
            <strong>proposed in the Bill and not yet in force</strong> until enacted and launched on{' '}
            {IRISH_SIA_RULES.launchDate}.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink">
                  <th className="py-2 pr-4 font-semibold">Feature</th>
                  <th className="py-2 font-semibold">Finance (No. 2) Bill 2026 rule</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Launch date</td>
                  <td className="py-2">1 July 2027 (via qualifying providers)</td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Who can open one</td>
                  <td className="py-2">
                    Irish tax-resident individuals aged 18 or over holding a PPSN
                  </td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Accounts per person</td>
                  <td className="py-2">
                    1 account per person at launch (multiple accounts to be considered in future
                    years)
                  </td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Annual contribution limit</td>
                  <td className="py-2">€12,000 per year (no minimum contribution)</td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Tax-free threshold</td>
                  <td className="py-2">
                    <strong>€50,000</strong> account value — 0% tax where value is at or below
                    €50,000
                  </td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Tax above €50,000</td>
                  <td className="py-2">
                    <strong>1% flat annual tax</strong> on the value above €50,000, based on the
                    average of daily account values
                  </td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Deemed disposal / Exit tax / CGT</td>
                  <td className="py-2">
                    Does not apply inside the Investment Account
                  </td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Tax reporting &amp; payment</td>
                  <td className="py-2">
                    Provider calculates, reports and pays any tax due to Revenue on your behalf
                  </td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Eligible investments</td>
                  <td className="py-2">
                    Listed shares, listed bonds, regulated-market instruments, and retail funds
                    including ETFs (no derivatives or crypto assets)
                  </td>
                </tr>
                <tr className="border-b border-line">
                  <td className="py-2 pr-4 font-medium text-ink">Lock-in / Portability</td>
                  <td className="py-2">
                    No minimum holding period; tax-neutral portability between providers to be
                    facilitated where possible
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <IrishIsaCalculator />

        <section>
          <h2 className={h2}>How it compares to Ireland’s enacted investment tax rules</h2>
          <ul className={list}>
            <li>
              <strong>Versus Irish &amp; EU ETFs outside the account:</strong> Outside the
              Investment Account, funds and ETFs face{' '}
              <Link href="/exit-tax-ireland" className={link}>
                38% exit tax in 2026 (35% from 1 January 2027 in the Bill)
              </Link>{' '}
              and the 8-year deemed disposal rule, with no annual exemption and no loss offset
              against CGT gains. Inside the Investment Account, gains up to €50,000 account value
              pay 0% tax and deemed disposal does not apply.
            </li>
            <li>
              <strong>Versus direct shares (CGT):</strong> Direct shares held outside the account
              are taxed only on disposal under{' '}
              <Link href="/capital-gains-tax-calculator" className={link}>
                Capital Gains Tax (31% from 7 October 2026 in the Bill, previously 33%)
              </Link>{' '}
              with a €1,270 annual exemption and loss carry-forward, while dividends are taxed
              annually at marginal income tax, USC and PRSI. Remember to track{' '}
              <Link href="/cgt-payment-deadlines-ireland" className={link}>
                CGT payment deadlines (15 December and 31 January)
              </Link>{' '}
              for non-wrapper sales.
            </li>
            <li>
              <strong>Versus bank deposits (DIRT):</strong> Bank savings pay 33% DIRT on interest
              every year. Investments inside the Investment Account carry market risk (values can
              fall as well as rise), unlike deposit-scheme protected bank savings, so consider your risk
              tolerance and emergency fund first.
            </li>
            <li>
              <strong>Part of Budget 2027:</strong> See the wider personal tax changes in our{' '}
              <Link href="/budget-2027" className={link}>
                Budget 2027 summary
              </Link>
              .
            </li>
          </ul>
        </section>

        <section>
          <h2 className={h2}>Official primary sources</h2>
          <ul className={list}>
            <li>
              <a href={GOV_FINANCE_BILL} className={link} rel="noopener noreferrer" target="_blank">
                Department of Finance — Finance (No. 2) Bill 2026 press release (19 October 2026)
              </a>
            </li>
            <li>
              <a href={GOV_ROADMAP} className={link} rel="noopener noreferrer" target="_blank">
                Department of Finance — Roadmap for the Taxation of Retail Investment (31 August
                2026)
              </a>
            </li>
            <li>
              <a
                href={OIREACHTAS_BILL_98}
                className={link}
                rel="noopener noreferrer"
                target="_blank"
              >
                Houses of the Oireachtas — Finance (No. 2) Bill 2026 (Bill 98 of 2026) legislative
                tracker
              </a>
            </li>
            <li>
              <a
                href={OIREACHTAS_PQ_DEC_2026}
                className={link}
                rel="noopener noreferrer"
                target="_blank"
              >
                Dáil Éireann Parliamentary Question 73 (3 December 2026) — Minister for Finance
                update on the 2027 Investment Account
              </a>
            </li>
          </ul>
        </section>
      </div>

      <SponsoredPartnerSlot slot="sia-broker" className="mt-8" />

      <Faq items={IRISH_ISA_FAQ} />
      <WebAppJsonLd
        name="Irish ISA / Savings & Investment Account (SIA) Calculator"
        path={PAGE_PATH}
        description={PAGE_DESC}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <RelatedCalculators current="irish-isa" />
    </main>
  );
}
