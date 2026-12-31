import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import type { FaqItem } from '@/components/Faq';
import type { Block } from '@/components/ArticleBlocks';
import {
  janNovDateStatus,
  leadsWithDecemberDeadline,
  type CgtSchedule
} from '@/lib/cgtDeadlinePhase';

export function deadlinesBlocks(s: CgtSchedule): Block[] {
  const later = leadsWithDecemberDeadline(s);
  const status = janNovDateStatus(s);
  const janNovCell =
    status === 'passed'
      ? 'Tuesday 15 December 2026 (passed)'
      : status === 'today'
        ? 'Tuesday 15 December 2026 (today)'
        : 'Tuesday 15 December 2026';
  const blocks: Block[] = [
    {
      k: 'p',
      t: '**Short version:** Irish capital gains tax (CGT) has two payment dates a year. Which one applies depends on **when you sold**, gifted or transferred the asset, not on when you file.'
    },
    ...(later
      ? [
          {
            k: 'p' as const,
            t: `**Next payment date: 31 January 2027**, for disposals in December 2026. The payment date for disposals from 1 January to 30 November 2026, 15 December 2026, has passed. Revenue says: "[A late payment will incur an interest charge](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx)". See our full guide to [CGT on December 2026 disposals (31 January 2027)](/cgt-december-disposals-31-january), or open the [CGT calculator pre-set for December 2026 disposals](/capital-gains-tax-calculator?period=december-2026).`
          }
        ]
      : []),
    {
      k: 'table',
      rows: later
        ? [
            ['Disposal date (2026)', 'Pay CGT by'],
            ['1 December to 31 December', '31 January 2027'],
            ['1 January to 30 November', janNovCell]
          ]
        : [
            ['Disposal date (2026)', 'Pay CGT by'],
            ['1 January to 30 November', janNovCell],
            ['1 December to 31 December', '31 January 2027']
          ]
    },
    {
      k: 'p',
      t: "Both dates come from Revenue's page, [When and how do you pay and file CGT?](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx). The CGT **return** is a separate date: 31 October of the following year (31 October 2027 for 2026 disposals), even if no tax is due."
    },
    {
      k: 'h2',
      t: 'What counts as the date of sale?'
    },
    {
      k: 'p',
      t: "Revenue says that for a disposal under a written contract, the time of disposal is usually the date of the contract. So if you signed a contract to sell shares or a property in late November but the money arrived in December, the contract date is usually the one that matters. If you are unsure, check Revenue's page or ask a professional."
    },
    {
      k: 'h2',
      t: 'Which rate applies in 2026?'
    },
    {
      k: 'ul',
      items: [
        '**33%** for disposals from 6 December 2012 to 6 October 2026.',
        "**31%** for most disposals from 7 October 2026. Revenue's [how to calculate CGT](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx) page already shows 31% for most gains.",
        '**Provisional:** the 31% was introduced by a Financial Resolution on 6 October 2026 and applies until the Finance (No. 2) Bill 2026 is enacted. If the Bill is not enacted, the rate would go back to 33% around 7 February 2027.'
      ]
    },
    {
      k: 'p',
      t: `Where the Bill stood when we last checked (${CGT_BILL_STATUS.checkedOn}): ${CGT_BILL_STATUS.summary} It is not law yet. Source: [Oireachtas bill tracker](${CGT_BILL_STATUS.source}).`
    },
    {
      k: 'p',
      t: 'There are other rates for specific gains, such as 33% for development land and 40% for foreign life policies and foreign investment products.'
    },
    {
      k: 'h2',
      t: 'A worked example with real rates'
    },
    {
      k: 'p',
      t: 'This is an illustration, not your case. Say you sell shares on 20 November 2026 for €20,000. You paid €12,000 for them, and your buying and selling costs were €200 in total.'
    },
    {
      k: 'ul',
      items: [
        'Sale price €20,000, less the €12,000 you paid and €200 of costs: chargeable gain **€7,800**.',
        'Less the €1,270 personal exemption: taxable gain **€6,530**.',
        'At 31%: **€2,024.30**. If the rate went back to 33% it would be **€2,154.90**.',
        // The example is a 20 November 2026 disposal, so its 15 December 2026 date is past from 16 December 2026 on.
        s.day > '2026-12-15'
          ? 'The disposal was between 1 January and 30 November, so the payment date was **15 December 2026**, which has passed.'
          : status === 'today'
            ? 'The disposal was between 1 January and 30 November, so the payment date is **today, 15 December 2026**.'
            : 'The disposal was between 1 January and 30 November, so the payment date is **15 December 2026**.'
      ]
    },
    {
      k: 'p',
      t: "Had you sold on 10 December instead, the same figures would give the same tax, but the payment date would be **31 January 2027**. The calculation counts the whole year's gains, not just one sale, so add your other gains and losses for 2026 before you work out the total."
    },
    {
      k: 'h2',
      t: 'The €1,270 exemption, losses and returns'
    },
    {
      k: 'ul',
      items: [
        'Individuals have a personal exemption of €1,270 a year. If your chargeable gain for the year is less than that, there is no CGT to pay (Revenue).',
        'Allowable losses can be deducted from chargeable gains in the same tax year. Unused losses can be carried forward to later years. See Revenue: [if you make a loss](https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/if-you-make-a-loss.aspx).',
        'You still have to file a CGT return by 31 October of the following year if you disposed of an asset, even if no tax is due.'
      ]
    },
    {
      k: 'h2',
      t: 'What if you miss the date?'
    },
    {
      k: 'p',
      t: 'Revenue says a late payment incurs an interest charge and a late return incurs a penalty. We have not listed the amounts here, so check Revenue for the current figures.'
    },
    {
      k: 'h2',
      t: 'How to pay'
    },
    {
      k: 'p',
      t: 'You must be registered for CGT to pay. Revenue says you can register in myAccount or ROS (the Revenue Online Service), before or after a disposal, and then pay there. Some people who are exempt from mandatory e-filing can pay another way; the details are on the Revenue page above.'
    },
    {
      k: 'h2',
      t: 'Funds and ETFs are different'
    },
    {
      k: 'p',
      t: 'Many funds and ETFs are not taxed under CGT. Gains on Irish-domiciled investment funds, and equivalent funds in other EU, EEA and OECD countries, are taxed through exit tax instead. That rate is 38% in 2026 ([Revenue eBrief 016/26](https://www.revenue.ie/en/tax-professionals/ebrief/2026/no-0162026.aspx)) and 35% from 1 January 2027. Our [exit tax guide](/exit-tax-ireland) explains the 8-year deemed disposal rule.'
    },
    {
      k: 'h2',
      t: 'A date to watch: 31 January 2027 is a Sunday'
    },
    {
      k: 'p',
      t: "31 January 2027 falls on a Sunday. We could not confirm from Revenue's page whether a payment on the next working day counts as on time, so do not assume it does. If your payment is for a December disposal, aim to pay by **Friday 29 January 2027** (our suggestion, not a Revenue rule). See [CGT on December 2026 disposals](/cgt-december-disposals-31-january) for payment steps."
    },
    {
      k: 'h2',
      t: 'Work out your own figures'
    },
    {
      k: 'p',
      t: 'Our free [capital gains tax calculator](/capital-gains-tax-calculator) estimates the tax and shows the payment date for the disposal date you enter. It is an estimate for common cases and does not cover every relief.'
    },
    {
      k: 'p',
      t: `*MyIrishTax is a free information site. This article is general information, not tax advice. Check your own position with Revenue or a qualified adviser. Rates and dates were checked against Revenue and the Oireachtas bill tracker on ${CGT_BILL_STATUS.checkedOn} and may change.*`
    }
  ];
  return blocks;
}

export function deadlinesFaq(s: CgtSchedule): FaqItem[] {
  const later = leadsWithDecemberDeadline(s);
  return [
    {
      q: 'When is CGT due for December 2026 disposals?',
      a: '31 January 2027 (Revenue). Because 31 January 2027 is a Sunday and Revenue does not state a weekend rollover rule, aim to pay by Friday 29 January 2027 (our suggestion, not a Revenue rule).'
    },
    later
      ? {
          q: 'What if I missed the 15 December 2026 CGT payment date?',
          a: 'The 15 December 2026 payment date for 1 January to 30 November 2026 disposals has passed. Revenue says: "A late payment will incur an interest charge." Pay through ROS or myAccount and check Revenue for current figures.'
        }
      : {
          q: 'When is CGT due for January to November 2026 disposals?',
          a: '15 December 2026 (Revenue). Revenue says: "A late payment will incur an interest charge."'
        },
    {
      q: 'When is the 2026 CGT return due?',
      a: '31 October 2027, even if no tax is due because of the €1,270 personal exemption, reliefs, or allowable losses (Revenue).'
    },
    {
      q: 'What is the Irish CGT rate for 2026 disposals?',
      a: `33% for disposals up to 6 October 2026, and 31% (provisional) for most disposals from 7 October 2026 until the Finance (No. 2) Bill 2026 is enacted. If not enacted, the rate would revert to 33% around 7 February 2027. The Bill was not law when we last checked on ${CGT_BILL_STATUS.checkedOn}.`
    },
    {
      q: 'Can I transfer my €1,270 CGT exemption to my spouse or civil partner?',
      a: 'No. Each individual has a €1,270 annual personal exemption, and Revenue states it cannot be transferred to a spouse or civil partner.'
    }
  ];
}
