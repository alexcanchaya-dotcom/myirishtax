'use client';

import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import { ArticleBlocks } from '@/components/ArticleBlocks';
import { Faq } from '@/components/Faq';
import { CGT_BILL_STATUS } from '@/lib/capitalGainsTax';
import {
  cgtSchedule,
  irishToday,
  leadsWithDecemberDeadline
} from '@/lib/cgtDeadlinePhase';
import { useIrishToday } from '@/lib/hooks/useIrishToday';
import { deadlinesBlocks, deadlinesFaq } from '@/lib/cgtDeadlinesArticle';

/** Date-aware body of /cgt-payment-deadlines-ireland: from 16 December it leads with 31 January 2027. */
export default function CgtDeadlinesArticle({
  serverDay
}: {
  serverDay: string;
}) {
  const today = useIrishToday(serverDay);
  const schedule = cgtSchedule(today) ?? cgtSchedule(irishToday())!;
  const later = leadsWithDecemberDeadline(schedule);
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader
        title={
          later
            ? 'CGT payment deadlines in Ireland: 31 January 2027 for December sales'
            : 'CGT payment deadlines in Ireland: 15 December and 31 January explained'
        }
      >
        <TrustStrip
          checkedDate={CGT_BILL_STATUS.checkedOn}
          sources={[
            {
              label: 'Revenue: when and how to pay and file CGT',
              href: 'https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx'
            },
            {
              label: 'Oireachtas: Finance (No. 2) Bill 2026 (now Act No. 46 of 2026)',
              href: 'https://www.oireachtas.ie/en/bills/bill/2026/98/'
            }
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>
      <ArticleBlocks blocks={deadlinesBlocks(schedule)} />
      <Faq items={deadlinesFaq(schedule)} />
      <RelatedCalculators current="cgt-deadlines" />
    </main>
  );
}
