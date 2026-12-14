import Link from 'next/link';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { CgtDeadlineStatus } from '@/components/cgt/CgtDeadlineStatus';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { pageMeta } from '@/lib/pageMeta';
import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import { cgtArticleTitle } from '@/lib/billing/cgtPublicCopy';
import { CgtDocumentTitle } from '@/components/cgt/CgtDocumentTitle';

// Rebuilt at most once an hour, so the title follows the Irish day without a redeploy.
export const revalidate = 3600;

export function generateMetadata() {
  return pageMeta({
  title: cgtArticleTitle(new Date()),
  description:
    "When to pay Irish CGT: 15 December for Jan–Nov sales, 31 January for December sales. Worked example and the provisional 31% rate. Not tax advice.",
  path: '/cgt-payment-deadlines-ireland',
});
}

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';

type Block =
  | { k: 'h2'; t: string }
  | { k: 'p'; t: string }
  | { k: 'ul'; items: string[] }
  | { k: 'table'; rows: string[][] };

// Content is plain text with **bold**, *italic* and [text](url) only. Internal links start with "/".
const BLOCKS: Block[] = [
  {
    "k": "p",
    "t": "**Short version:** Irish capital gains tax (CGT) has two payment dates a year. Which one applies depends on **when you sold**, gifted or transferred the asset, not on when you file."
  },
  {
    "k": "table",
    "rows": [
      [
        "Disposal date (2026)",
        "Pay CGT by"
      ],
      [
        "1 January to 30 November",
        "Tuesday 15 December 2026"
      ],
      [
        "1 December to 31 December",
        "31 January 2027"
      ]
    ]
  },
  {
    "k": "p",
    "t": "Both dates come from Revenue's page, [When and how do you pay and file CGT?](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx). The CGT **return** is a separate date: 31 October of the following year (31 October 2027 for 2026 disposals), even if no tax is due."
  },
  {
    "k": "h2",
    "t": "What counts as the date of sale?"
  },
  {
    "k": "p",
    "t": "Revenue says that for a disposal under a written contract, the time of disposal is usually the date of the contract. So if you signed a contract to sell shares or a property in late November but the money arrived in December, the contract date is usually the one that matters. If you are unsure, check Revenue's page or ask a professional."
  },
  {
    "k": "h2",
    "t": "Which rate applies in 2026?"
  },
  {
    "k": "ul",
    "items": [
      "**33%** for disposals from 6 December 2012 to 6 October 2026.",
      "**31%** for most disposals from 7 October 2026. Revenue's [how to calculate CGT](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx) page already shows 31% for most gains.",
      "**Provisional:** the 31% was introduced by a Financial Resolution on 6 October 2026 and applies until the Finance (No. 2) Bill 2026 is enacted. If the Bill is not enacted, the rate would go back to 33% around 7 February 2027."
    ]
  },
  {
    "k": "p",
    "t": `Where the Bill stood when we last checked (${CGT_BILL_STATUS.checkedOn}): ${CGT_BILL_STATUS.summary} It is not law yet. Source: [Oireachtas bill tracker](${CGT_BILL_STATUS.source}).`
  },
  {
    "k": "p",
    "t": "There are other rates for specific gains, such as 33% for development land and 40% for foreign life policies and foreign investment products."
  },
  {
    "k": "h2",
    "t": "A worked example with real rates"
  },
  {
    "k": "p",
    "t": "This is an illustration, not your case. Say you sell shares on 20 November 2026 for €20,000. You paid €12,000 for them, and your buying and selling costs were €200 in total."
  },
  {
    "k": "ul",
    "items": [
      "Sale price €20,000, less the €12,000 you paid and €200 of costs: chargeable gain **€7,800**.",
      "Less the €1,270 personal exemption: taxable gain **€6,530**.",
      "At 31%: **€2,024.30**. If the rate went back to 33% it would be **€2,154.90**.",
      "The disposal was between 1 January and 30 November, so the payment date is **15 December 2026**."
    ]
  },
  {
    "k": "p",
    "t": "Had you sold on 10 December instead, the same figures would give the same tax, but the payment date would be **31 January 2027**. The calculation counts the whole year's gains, not just one sale, so add your other gains and losses for 2026 before you work out the total."
  },
  {
    "k": "h2",
    "t": "The €1,270 exemption, losses and returns"
  },
  {
    "k": "ul",
    "items": [
      "Individuals have a personal exemption of €1,270 a year. If your chargeable gain for the year is less than that, there is no CGT to pay (Revenue).",
      "Allowable losses can be deducted from chargeable gains in the same tax year. Unused losses can be carried forward to later years. See Revenue: [if you make a loss](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/if-you-make-a-loss.aspx).",
      "You still have to file a CGT return by 31 October of the following year if you disposed of an asset, even if no tax is due."
    ]
  },
  {
    "k": "h2",
    "t": "What if you miss the date?"
  },
  {
    "k": "p",
    "t": "Revenue says a late payment incurs an interest charge and a late return incurs a penalty. We have not listed the amounts here, so check Revenue for the current figures."
  },
  {
    "k": "h2",
    "t": "How to pay"
  },
  {
    "k": "p",
    "t": "You must be registered for CGT to pay. Revenue says you can register in myAccount or ROS (the Revenue Online Service), before or after a disposal, and then pay there. Some people who are exempt from mandatory e-filing can pay another way; the details are on the Revenue page above."
  },
  {
    "k": "h2",
    "t": "Funds and ETFs are different"
  },
  {
    "k": "p",
    "t": "Many funds and ETFs are not taxed under CGT. Gains on Irish-domiciled investment funds, and equivalent funds in other EU, EEA and OECD countries, are taxed through exit tax instead. That rate is 38% from 1 January 2026 ([Revenue eBrief 016/26](https://www.revenue.ie/en/tax-professionals/ebrief/2026/no-0162026.aspx)). Our [exit tax guide](/exit-tax-ireland) explains the 8-year deemed disposal rule."
  },
  {
    "k": "h2",
    "t": "A date to watch: 31 January 2027 is a Sunday"
  },
  {
    "k": "p",
    "t": "31 January 2027 falls on a Sunday. We could not confirm from Revenue's page whether a payment on the next working day counts as on time, so do not assume it does. If your payment is for a December disposal, plan to pay before the weekend."
  },
  {
    "k": "h2",
    "t": "Work out your own figures"
  },
  {
    "k": "p",
    "t": "Our free [capital gains tax calculator](/capital-gains-tax-calculator) estimates the tax and shows the payment date for the disposal date you enter. It is an estimate for common cases and does not cover every relief."
  },
  {
    "k": "p",
    "t": `*MyIrishTax is a free information site. This article is general information, not tax advice. Check your own position with Revenue or a qualified adviser. Rates and dates were checked against Revenue and the Oireachtas bill tracker on ${CGT_BILL_STATUS.checkedOn} and may change.*`
  }
];

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((.+?)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={i++}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={i++}>{m[2]}</em>);
    else if (m[4].startsWith('/'))
      out.push(
        <Link key={i++} href={m[4]} className={link}>
          {m[3]}
        </Link>,
      );
    else
      out.push(
        <a key={i++} href={m[4]} className={link} target="_blank" rel="noopener noreferrer">
          {m[3]}
        </a>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function CgtPaymentDeadlinesPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="CGT payment deadlines in Ireland: 15 December and 31 January explained">
        <TrustStrip
          sources={[
            {
              label: 'Revenue: when and how to pay and file CGT',
              href: 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx',
            },
            { label: 'Oireachtas: Finance (No. 2) Bill 2026', href: 'https://www.oireachtas.ie/en/bills/bill/2026/98/' },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>
      <CgtDocumentTitle page="article" />
      <CgtDeadlineStatus />
      <div className="mt-8 space-y-4 text-base leading-relaxed text-ink-muted">
        {BLOCKS.map((b, n) => {
          if (b.k === 'h2')
            return (
              <h2 key={n} className="pt-4 text-xl font-semibold text-ink">
                {b.t}
              </h2>
            );
          if (b.k === 'p') return <p key={n}>{inline(b.t)}</p>;
          if (b.k === 'ul')
            return (
              <ul key={n} className="list-disc space-y-2 pl-5">
                {b.items.map((it) => (
                  <li key={it}>{inline(it)}</li>
                ))}
              </ul>
            );
          return (
            <table key={n} className="w-full border-collapse text-left text-sm text-ink">
              <thead>
                <tr>
                  {b.rows[0].map((c) => (
                    <th key={c} className="border-b border-line py-2 pr-4 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.slice(1).map((r) => (
                  <tr key={r[0]}>
                    {r.map((c) => (
                      <td key={c} className="border-b border-line py-2 pr-4">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })}
      </div>
      <RelatedCalculators current="cgt-deadlines" />
    </main>
  );
}
