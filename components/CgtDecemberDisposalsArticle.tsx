'use client';

import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { Faq } from '@/components/Faq';
import { ArticleBlocks } from '@/components/ArticleBlocks';
import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import { cgtSchedule, irishToday } from '@/lib/cgtDeadlinePhase';
import { useIrishToday } from '@/lib/hooks/useIrishToday';
import {
  DECEMBER_FAQ,
  decemberBlocks,
  EXEMPT,
  WHEN
} from '@/lib/cgtDecemberArticle';

/** Date-aware body of /cgt-december-disposals-31-january: 15 December is "today"/"upcoming" until 15 Dec, "passed" from 16 Dec. */
export default function CgtDecemberDisposalsArticle({
  serverDay
}: {
  serverDay: string;
}) {
  const today = useIrishToday(serverDay);
  const schedule = cgtSchedule(today) ?? cgtSchedule(irishToday())!;
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="CGT on December 2026 disposals: pay by 31 January 2027">
        <TrustStrip
          checkedDate={CGT_BILL_STATUS.checkedOn}
          sources={[
            { label: 'Revenue: when and how to pay and file CGT', href: WHEN },
            { label: 'Revenue: what is exempt from CGT', href: EXEMPT },
            {
              label: 'Oireachtas: Finance (No. 2) Bill 2026 (now Act No. 46 of 2026)',
              href: 'https://www.oireachtas.ie/en/bills/bill/2026/98/'
            }
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>
      <ArticleBlocks blocks={decemberBlocks(schedule)} />
      <Faq items={DECEMBER_FAQ} />
      <RelatedCalculators current="cgt-december" />
    </main>
  );
}
