'use client';

import { CGT_HOME_LINK, cgtHomeLinkText } from '@/lib/billing/cgtPublicCopy';
import { useIrishNow } from './useIrishNow';

/** Home-page link text. Server render: as built. Browser: switches from 16 December to 31 January. */
export function CgtHomeLinkText({ now }: { now?: Date | string | number }) {
  const at = useIrishNow(now);
  return <>{at === null ? CGT_HOME_LINK : cgtHomeLinkText(at)}</>;
}
