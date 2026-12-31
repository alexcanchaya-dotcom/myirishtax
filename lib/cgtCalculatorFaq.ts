import type { FaqItem } from '@/components/Faq';
import type { CgtSchedule } from '@/lib/cgtDeadlinePhase';
import { weekendNote } from '@/lib/cgtDeadlinePhase';
import { REVENUE_WHEN_URL } from '@/lib/cgtDeadlinePhase';
import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';

/**
 * The calculator page's 7 questions. Only the first answer depends on the date: before 16 December it gives
 * both payment dates, from 16 December it leads with the 31 January date for December disposals.
 */
export function cgtCalculatorFaq(s: CgtSchedule): FaqItem[] {
  const weekend = weekendNote(s);
  const paymentAnswer =
    s.phase === 'before-dec-15'
      ? `It depends on when you sold. For disposals between 1 January and 30 November, pay by 15 December of the same year. For disposals in December, pay by 31 January of the next year. For ${s.janNovYear} that means ${s.janNovDueLabel} and ${s.decemberDueLabel} (Revenue).${weekend ? ' ' + weekend : ''}`
      : `For disposals in December ${s.decemberYear}, pay by ${s.decemberDueLabel} (Revenue).${weekend ? ' ' + weekend : ''}${
          s.phase === 'after-dec-15'
            ? ` The payment date for disposals from 1 January to 30 November ${s.janNovYear}, ${s.janNovDueLabel}, has passed. Revenue says: \"A late payment will incur an interest charge\" (${REVENUE_WHEN_URL}).`
            : ''
        }`;

  return [
    {
      q: 'When do I have to pay capital gains tax in Ireland?',
      a: paymentAnswer
    },
    {
      q: 'What is the CGT rate in Ireland in 2026?',
      a: `33% for disposals up to 6 October 2026, and 31% for most disposals from 7 October 2026. The 31% is provisional: it was set by a Financial Resolution on 6 October 2026 and applies until the Finance (No. 2) Bill 2026 is enacted. If the Bill is not enacted, the rate would go back to 33% around 7 February 2027. The Bill was not law when we last checked the Oireachtas bill tracker on ${CGT_BILL_STATUS.checkedOn}.`
    },
    {
      q: 'How much of my gain is tax-free?',
      a: 'An individual has a personal exemption of €1,270 each year. If your chargeable gain for the year is less than that, you do not pay CGT. You cannot transfer your exemption to your spouse or civil partner (Revenue).'
    },
    {
      q: 'Do I need to file a return if I owe no CGT?',
      a: 'Yes. If you disposed of an asset, you file a CGT return by 31 October of the year after the disposal, even if no tax is due because of reliefs or allowable losses (Revenue).'
    },
    {
      q: 'What is the date of sale if I sign a contract?',
      a: 'For a disposal under a written contract, the time of disposal is usually the date of the contract (Revenue). That date decides whether you pay by 15 December or 31 January.'
    },
    {
      q: 'Can a loss reduce my CGT?',
      a: 'An allowable loss can be deducted from chargeable gains in the same tax year. Unused losses can be carried forward to later years. Revenue also has rules for spouses and civil partners. See the Revenue page on losses linked above.'
    },
    {
      q: 'Is tax on ETFs and funds the same as CGT?',
      a: 'Usually not. Many funds and ETFs are taxed under exit tax instead: 38% in 2026, 35% from 1 January 2027, with a deemed disposal every 8 years. See the exit tax guide on this site.'
    }
  ];
}
