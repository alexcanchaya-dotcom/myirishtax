'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { cgtFunnelFor } from '@/lib/billing/cgtDeadlines';

const subscribe = () => () => {};
const clientNow = () => Date.now();
const serverNow = () => null;

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const WHEN =
  'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx';

/**
 * The "When is CGT due" box on the calculator (#126). Before 16 December it lists both 2026 payment dates, as
 * built. From 16 December to 31 January (Irish calendar day, read in the browser so the static page is right on
 * the day) it says the 15 December date has passed and shows 31 January 2027 for December 2026 disposals.
 * The server render has no date, so it shows the built list; the browser updates it after the page loads.
 */
export function CgtDatesBox({ now }: { now?: Date | string | number }) {
  const stamp = useSyncExternalStore(subscribe, clientNow, serverNow);
  const at = now ?? stamp;
  const funnel = at === null ? null : cgtFunnelFor(at);
  const switched = funnel !== null && funnel.phase !== 'before-dec-15';

  return (
    <section
      aria-labelledby="cgt-dates-heading"
      className="card mb-6 text-sm text-ink"
      data-testid="cgt-dates-box"
      data-phase={funnel ? funnel.phase : undefined}
    >
      {switched ? (
        <>
          <h2 id="cgt-dates-heading" className="text-lg font-semibold">
            When is CGT due for December 2026 sales?
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              Sold, gifted or transferred in December 2026: pay by <strong>31 January 2027</strong>.
            </li>
            <li>
              The payment date for disposals from 1 January to 30 November 2026 was 15 December 2026, which has
              passed.
            </li>
          </ul>
        </>
      ) : (
        <>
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
        </>
      )}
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
  );
}
