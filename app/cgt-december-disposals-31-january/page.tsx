import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { Faq, type FaqItem } from '@/components/Faq';
import { ArticleBlocks, type Block } from '@/components/ArticleBlocks';
import { pageMeta } from '@/lib/pageMeta';
import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';

export const metadata = pageMeta({
  title: 'CGT on December Sales: Pay by 31 January 2027 (Ireland)',
  description:
    'Sold or gifted an asset in December 2026? Irish CGT is due 31 January 2027, a Sunday. Dates, the 31% provisional rate and how to pay. Not tax advice.',
  path: '/cgt-december-disposals-31-january'
});

const WHEN =
  'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx';
const HOW =
  'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx';
const EXEMPT =
  'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/what-is-exempt-from-cgt.aspx';

const BLOCKS: Block[] = [
  {
    k: 'p',
    t: `**Short version:** if you sold, gifted or transferred an asset between 1 and 31 December 2026, Revenue says you pay the capital gains tax (CGT) by **31 January 2027**. That date is a **Sunday**, so aim to pay by **Friday 29 January 2027**. You still file a CGT return by 31 October 2027, even if no tax is due.`
  },
  {
    k: 'table',
    rows: [
      ['Disposal date (2026)', 'Pay CGT by', 'File the return by'],
      [
        '1 January to 30 November',
        '15 December 2026 (passed)',
        '31 October 2027'
      ],
      ['1 December to 31 December', '31 January 2027', '31 October 2027']
    ]
  },
  {
    k: 'p',
    t: `Dates are from Revenue's page, [When and how do you pay and file CGT?](${WHEN}). The date that counts is the date you sold, gifted or transferred the asset, not the date you file.`
  },
  { k: 'h2', t: 'The 31 January date falls on a Sunday' },
  {
    k: 'p',
    t: "Revenue's page gives 31 January as the payment date for December disposals. It does not say what happens when that date is a weekend, and we did not find a Revenue rule that moves it. So do not count on the date moving. Paying by Friday 29 January 2027 keeps you clear whichever way it is read. This is our suggestion, not a Revenue rule."
  },
  { k: 'h2', t: 'What counts as the date of sale?' },
  {
    k: 'p',
    t: 'Revenue says that for a disposal under a written contract, the time of disposal is usually the date of the contract. So a contract signed on 30 November is usually a November disposal, due 15 December, even if the money arrives later. A contract signed on 1 December or later is usually a December disposal, due 31 January. If you are unsure, check the Revenue page or ask a professional.'
  },
  { k: 'h2', t: 'How the tax is worked out' },
  {
    k: 'ul',
    items: [
      'CGT is charged on your **chargeable gain** for the whole tax year: the sale price (or market value for a gift) less what you paid and allowable expenses, with any allowable losses taken off.',
      `Each individual has a personal exemption of **€1,270** a year. If your chargeable gain is less than that, there is no CGT to pay. You cannot transfer the exemption to your spouse or civil partner ([Revenue: what is exempt from CGT?](${EXEMPT})).`,
      `The rate is **31%** for most gains on disposals from 7 October 2026 ([Revenue: how to calculate CGT](${HOW})). Other rates apply to specific gains, such as 33% for development land.`
    ]
  },
  {
    k: 'p',
    t: 'Illustration only, not a real case: a taxable gain after the exemption of €8,730 (a €10,000 chargeable gain less the €1,270 exemption) is €2,706.30 of CGT at 31%, or €2,880.90 at 33%. To try your own figures, use the [CGT calculator](/capital-gains-tax-calculator).'
  },
  { k: 'h2', t: 'The 31% rate is provisional' },
  {
    k: 'p',
    t: `The 31% was introduced by a Financial Resolution on 6 October 2026 and applies until the Finance (No. 2) Bill 2026 is enacted. If the Bill is not enacted, the rate would go back to 33% around 7 February 2027, which is after the 31 January payment date. Where the Bill stood when we last checked (${CGT_BILL_STATUS.checkedOn}): ${CGT_BILL_STATUS.summary} It is not law yet. Source: [Oireachtas bill tracker](${CGT_BILL_STATUS.source}).`
  },
  { k: 'h2', t: 'How to pay' },
  {
    k: 'p',
    t: `Revenue says you must be registered for CGT in order to make a payment. You can register in myAccount or ROS, before or after the disposal. If you are not registered, you register and pay online through ROS or myAccount. If you are exempt from mandatory e-filing, you can email Revenue's Payment Accounting section or send payment with the CGT Payslip B (the later period). See [Revenue's page](${WHEN}) for the steps. Do not leave registration to the last day.`
  },
  { k: 'h2', t: 'If you missed 15 December' },
  {
    k: 'p',
    t: "Revenue says a late payment will incur an interest charge and a late return a penalty. If you sold between 1 January and 30 November 2026 and have not paid, pay as soon as you can and check Revenue's page for the next step."
  },
  {
    k: 'p',
    t: '*MyIrishTax is a free information site. This article is general information, not tax advice. Check your own position with Revenue or a qualified adviser.*'
  }
];

const FAQ: FaqItem[] = [
  {
    q: 'When is CGT due on December 2026 disposals?',
    a: "By 31 January 2027 (Revenue). That date is a Sunday, and Revenue's page does not say it moves, so aim to pay by Friday 29 January 2027."
  },
  {
    q: 'Is 31 January 2027 really the deadline if it is a Sunday?',
    a: 'Revenue lists 31 January as the date and we did not find a Revenue rule that moves a weekend date. Do not count on it moving. Paying by Friday 29 January is the safe choice. That is our suggestion, not a Revenue rule.'
  },
  {
    q: 'Do I still file a return by 31 October 2027?',
    a: 'Yes. You file the CGT return by 31 October of the year after the disposal, even if no tax is due because of reliefs or allowable losses (Revenue).'
  },
  {
    q: 'How much of my gain is tax-free?',
    a: 'An individual has a personal exemption of €1,270 each year. You cannot transfer it to your spouse or civil partner (Revenue).'
  },
  {
    q: 'What is the CGT rate on December 2026 disposals?',
    a: `31% for most gains. It is provisional until the Finance (No. 2) Bill 2026 is enacted; if the Bill is not enacted, the rate would go back to 33% around 7 February 2027. The Bill was not law when we last checked on ${CGT_BILL_STATUS.checkedOn}.`
  },
  {
    q: 'What if I signed the contract in November but was paid in December?',
    a: 'For a disposal under a written contract, the time of disposal is usually the date of the contract (Revenue), so that case is usually a November disposal, due 15 December 2026.'
  }
];

export default function CgtDecemberDisposalsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="CGT on December 2026 disposals: pay by 31 January 2027">
        <TrustStrip
          sources={[
            { label: 'Revenue: when and how to pay and file CGT', href: WHEN },
            { label: 'Revenue: what is exempt from CGT', href: EXEMPT },
            {
              label: 'Oireachtas: Finance (No. 2) Bill 2026',
              href: 'https://www.oireachtas.ie/en/bills/bill/2026/98/'
            }
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>
      <ArticleBlocks blocks={BLOCKS} />
      <Faq items={FAQ} />
      <RelatedCalculators current="cgt-december" />
    </main>
  );
}
