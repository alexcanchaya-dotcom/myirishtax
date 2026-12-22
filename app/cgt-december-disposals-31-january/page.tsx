import CgtDecemberDisposalsArticle from '@/components/CgtDecemberDisposalsArticle';
import DecemberCgtSplitHelper from './DecemberCgtSplitHelper';
import { SponsoredPartnerSlot } from '@/components/SponsoredPartnerSlot';
import { pageMeta } from '@/lib/pageMeta';
import { irishToday } from '@/lib/cgtDeadlinePhase';

// Rebuild the static page hourly so the 15 December wording moves on from 16 December without a deploy.
export const revalidate = 3600;

export const metadata = pageMeta({
  title: 'CGT on December Sales: Pay by 31 January 2027 (Ireland)',
  description:
    'Sold or gifted an asset in December 2026? Irish CGT is due 31 January 2027, a Sunday. Dates, the 31% provisional rate and how to pay. Not tax advice.',
  path: '/cgt-december-disposals-31-january'
});

export default function CgtDecemberDisposalsPage() {
  return (
    <>
      <CgtDecemberDisposalsArticle serverDay={irishToday()} />
      <DecemberCgtSplitHelper />
      <SponsoredPartnerSlot
        slot="cgt-filing"
        className="mx-auto max-w-2xl px-4 pb-12 sm:px-6"
      />
    </>
  );
}
