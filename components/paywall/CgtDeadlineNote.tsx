'use client';

import { useSyncExternalStore } from 'react';
import { cgtFunnelCopy, cgtFunnelFor } from '@/lib/billing/cgtDeadlines';

const subscribe = () => () => {};
const clientNow = () => Date.now();
const serverNow = () => null;

/**
 * The "what is due when" sentence. The site is built ahead of time, so the date is read in the browser (Irish
 * calendar day) after the page loads; that way the sentence is right on the day without a rebuild. Pass now
 * only in tests or to fix a date; then it renders the same on the server and in the browser.
 */
export function CgtDeadlineNote({ now }: { now?: Date | string | number }) {
  const stamp = useSyncExternalStore(subscribe, clientNow, serverNow);
  const at = now ?? stamp;
  if (at === null) return null;
  const funnel = cgtFunnelFor(at);
  if (!funnel) return null;
  return (
    <p data-testid="cgt-deadline-note" data-phase={funnel.phase} className="mt-1">
      {cgtFunnelCopy(funnel)}
    </p>
  );
}
