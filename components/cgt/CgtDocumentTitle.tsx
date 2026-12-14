'use client';

import { useEffect } from 'react';
import { cgtArticleTitle, cgtCalcTitle } from '@/lib/billing/cgtPublicCopy';
import { useIrishNow } from './useIrishNow';

/**
 * Keeps the browser tab title in step with today's Irish day. The page is statically built and revalidated
 * hourly, so between revalidations the served <title> can lag. Next.js writes the served title back into
 * <head> after hydration, so this sets the title once the page loads and again whenever <head> changes it.
 */
export function CgtDocumentTitle({ page, now }: { page: 'calculator' | 'article'; now?: Date | string | number }) {
  const at = useIrishNow(now);
  useEffect(() => {
    if (at === null) return;
    const want = page === 'calculator' ? cgtCalcTitle(at) : cgtArticleTitle(at);
    const apply = () => {
      if (document.title !== want) document.title = want;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [at, page]);
  return null;
}
