'use client';

import { useSyncExternalStore } from 'react';
import { irishToday } from '@/lib/cgtDeadlinePhase';

const noSubscription = () => () => {};

/**
 * Today in Ireland (YYYY-MM-DD). The server render and hydration use the day the page was last (re)built, so
 * statically prerendered pages with hourly revalidation never hydrate-mismatch; the browser then switches to
 * the visitor's real Irish day.
 */
export function useIrishToday(serverDay: string) {
  return useSyncExternalStore(
    noSubscription,
    () => irishToday(),
    () => serverDay
  );
}
