/**
 * Browser-side helpers for the upgrade buttons. They never throw: every outcome is either a Stripe URL to go to
 * or a plain-English error to show.
 */
export type BillingResult = { url: string } | { error: string };

type FetchLike = (input: string, init?: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;

const NOT_AVAILABLE = 'Card payments are not available yet.';
const GENERIC = 'Something went wrong. Please try again in a moment.';

async function post(path: string, body: unknown, fetchFn: FetchLike): Promise<BillingResult> {
  try {
    const response = await fetchFn(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    let data: { url?: unknown; error?: unknown } = {};
    try {
      data = await response.json();
    } catch {
      /* not JSON */
    }
    if (response.ok && typeof data.url === 'string' && data.url.startsWith('https://')) {
      return { url: data.url };
    }
    if (response.status === 503) return { error: NOT_AVAILABLE };
    if (response.status === 401) return { error: 'Please sign in first.' };
    if (typeof data.error === 'string' && data.error && response.status < 500) return { error: data.error };
    return { error: GENERIC };
  } catch {
    return { error: GENERIC };
  }
}

export function startCheckout(
  plan: 'premium' | 'professional',
  interval: 'month' | 'year' = 'month',
  fetchFn: FetchLike = (i, init) => fetch(i, init),
): Promise<BillingResult> {
  return post('/api/stripe/checkout', { plan, interval }, fetchFn);
}

export function openBillingPortal(fetchFn: FetchLike = (i, init) => fetch(i, init)): Promise<BillingResult> {
  return post('/api/stripe/portal', {}, fetchFn);
}
