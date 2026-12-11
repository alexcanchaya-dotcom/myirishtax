'use client';

import { useSession } from 'next-auth/react';
import { AdSlot } from '@/components/AdSlot';
import { isPaidSubscriber } from '@/lib/adPolicy';

/** The ad slot used in the site layout, below the page content. Hidden for paid subscribers. */
export function SiteAdvert() {
  const { data } = useSession();
  return <AdSlot slot="footer" paid={isPaidSubscriber(data?.user?.subscriptionTier, data?.user?.subscriptionStatus)} />;
}
