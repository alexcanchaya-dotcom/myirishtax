import Link from 'next/link';
import { weekendNote, type CgtSchedule } from '@/lib/cgtDeadlinePhase';

const WHEN =
  'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx';
const link =
  'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';

/**
 * "When is CGT due?" box on the calculator page. Leads with the date that matters on the reader's day:
 * both dates up to 15 December, then the 31 January date for December disposals from 16 December.
 * Plain sentences only: no countdowns, no pressure, no claim about what Revenue does with a weekend date.
 */
export function CgtDatesBox({ schedule: s }: { schedule: CgtSchedule }) {
  const weekend = weekendNote(s);
  const returnYear = s.decemberYear + 1;
  const before = s.phase === 'before-dec-15';
  const heading = before
    ? `When is CGT due for ${s.janNovYear} sales?`
    : `When is CGT due? December ${s.decemberYear} sales: by ${s.decemberDueLabel}`;

  const december = (
    <li>
      Sold, gifted or transferred in December {s.decemberYear}: pay by{' '}
      <strong>{s.decemberDueLabel}</strong>.{weekend ? <> {weekend}</> : null}
    </li>
  );
  const janNov = (
    <li>
      Sold, gifted or transferred between 1 January and 30 November{' '}
      {s.janNovYear}:{' '}
      {before ? (
        <>
          pay by <strong>{s.janNovDueLabel}</strong>. Revenue says late payment
          incurs interest.
        </>
      ) : (
        <>
          the payment date, <strong>{s.janNovDueLabel}</strong>, has passed.{' '}
          Revenue says:{' '}
          <a
            href={WHEN}
            className={link}
            target="_blank"
            rel="noopener noreferrer"
          >
            &ldquo;A late payment will incur an interest charge&rdquo;
          </a>
          .
        </>
      )}
    </li>
  );

  return (
    <section
      aria-labelledby="cgt-dates-heading"
      className="card mb-6 text-sm text-ink"
      data-phase={s.phase}
    >
      <h2 id="cgt-dates-heading" className="text-lg font-semibold">
        {heading}
      </h2>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        {before ? (
          <>
            {janNov}
            {december}
          </>
        ) : (
          <>
            {december}
            {s.janNovDue ? janNov : null}
          </>
        )}
      </ul>
      <p className="mt-3 text-ink-muted">
        The CGT return for {s.decemberYear} is due by 31 October {returnYear},
        even if no tax is due. Source:{' '}
        <a
          href={WHEN}
          className={link}
          target="_blank"
          rel="noopener noreferrer"
        >
          Revenue: when and how to pay and file
        </a>
        . Read{' '}
        <Link href="/cgt-december-disposals-31-january" className={link}>
          CGT on December disposals
        </Link>{' '}
        or the{' '}
        <Link href="/cgt-payment-deadlines-ireland" className={link}>
          deadlines explained
        </Link>
        . This is general information, not tax advice.
      </p>
    </section>
  );
}
