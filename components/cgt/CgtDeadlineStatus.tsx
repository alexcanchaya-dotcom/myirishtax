'use client';

import { useSyncExternalStore } from 'react';
import { cgtFunnelCopy, cgtFunnelFor } from '@/lib/billing/cgtDeadlines';

const subscribe = () => () => {};
const clientNow = () => Date.now();
const serverNow = () => null;

/**
 * On the deadlines article, one dated sentence from 16 December to 31 January: the 15 December date has passed
 * (or, in January, simply) December disposals are due 31 January. Nothing is rendered before 16 December or
 * from 1 February, and nothing on the server, so the article reads as built outside that window.
 */
export function CgtDeadlineStatus({ now }: { now?: Date | string | number }) {
  const stamp = useSyncExternalStore(subscribe, clientNow, serverNow);
  const at = now ?? stamp;
  if (at === null) return null;
  const funnel = cgtFunnelFor(at);
  if (!funnel || funnel.phase === 'before-dec-15') return null;
  return (
    <p data-testid="cgt-deadline-status" data-phase={funnel.phase} className="card mt-6 text-sm text-ink">
      {cgtFunnelCopy(funnel)}
    </p>
  );
}
