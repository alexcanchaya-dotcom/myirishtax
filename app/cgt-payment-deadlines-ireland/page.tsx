import CgtDeadlinesArticle from '@/components/CgtDeadlinesArticle';
import CgtLossCarryForwardHelper from './CgtLossCarryForwardHelper';
import { pageMeta } from '@/lib/pageMeta';
import {
  cgtSchedule,
  irishToday,
  leadsWithDecemberDeadline
} from '@/lib/cgtDeadlinePhase';

// Rebuild the static page hourly so the wording moves on from 15 December without a deploy.
export const revalidate = 3600;

export function generateMetadata() {
  const later = leadsWithDecemberDeadline(cgtSchedule(irishToday())!);
  return pageMeta({
    title: later
      ? 'CGT Deadlines Ireland: December Sales Due 31 Jan 2027'
      : 'CGT Payment Deadlines in Ireland: 15 Dec and 31 Jan',
    description: later
      ? 'December 2026 sales: Irish CGT is due 31 January 2027. The 15 December date has passed. The provisional 31% rate. Not tax advice.'
      : 'When to pay Irish CGT: 15 December for Jan–Nov sales, 31 January for December sales. Worked example and the provisional 31% rate. Not tax advice.',
    path: '/cgt-payment-deadlines-ireland'
  });
}

export default function Page() {
  return (
    <>
      <CgtDeadlinesArticle serverDay={irishToday()} />
      <CgtLossCarryForwardHelper />
    </>
  );
}
