'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const clientNow = () => Date.now();
const serverNow = () => null;

/**
 * The current time in the browser, or null on the server and during hydration, so server HTML and the first
 * client render match. Pass a fixed value (tests) to skip the clock.
 */
export function useIrishNow(fixed?: Date | string | number): number | Date | string | null {
  const stamp = useSyncExternalStore(subscribe, clientNow, serverNow);
  return fixed ?? stamp;
}
