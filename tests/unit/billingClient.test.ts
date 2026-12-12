import { openBillingPortal, startCheckout } from '../../lib/billing/client';

const reply = (status: number, body: unknown) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });

describe('startCheckout', () => {
  it('returns the Stripe URL on success and sends plan and interval', async () => {
    const fetchFn = jest.fn(reply(200, { url: 'https://checkout.stripe.com/c/pay/abc' }));
    expect(await startCheckout('professional', 'year', fetchFn)).toEqual({ url: 'https://checkout.stripe.com/c/pay/abc' });
    expect(fetchFn).toHaveBeenCalledWith('/api/stripe/checkout', expect.objectContaining({ method: 'POST', body: JSON.stringify({ plan: 'professional', interval: 'year' }) }));
  });

  it('defaults to monthly', async () => {
    const fetchFn = jest.fn(reply(200, { url: 'https://checkout.stripe.com/x' }));
    await startCheckout('premium', undefined, fetchFn);
    expect(JSON.parse((fetchFn.mock.calls[0] as any)[1].body)).toEqual({ plan: 'premium', interval: 'month' });
  });

  it('gives a message instead of hanging when checkout is off (503), signed out (401) or already subscribed (409)', async () => {
    expect(await startCheckout('premium', 'month', reply(503, { error: 'Card payments are not available yet' }))).toEqual({ error: 'Card payments are not available yet.' });
    expect(await startCheckout('premium', 'month', reply(401, { error: 'x' }))).toEqual({ error: 'Please sign in first.' });
    expect(await startCheckout('premium', 'month', reply(409, { error: 'You already have this plan or a higher one' }))).toEqual({ error: 'You already have this plan or a higher one' });
  });

  it('a generic message for server errors, network failures and unreadable replies', async () => {
    const generic = { error: 'Something went wrong. Please try again in a moment.' };
    expect(await startCheckout('premium', 'month', reply(502, { error: 'Could not start checkout. Please try again.' }))).toEqual(generic);
    expect(await startCheckout('premium', 'month', async () => { throw new Error('offline'); })).toEqual(generic);
    expect(await startCheckout('premium', 'month', async () => ({ ok: true, status: 200, json: async () => { throw new Error('not json'); } }))).toEqual(generic);
  });

  it('refuses a success reply with no URL or a non-https URL', async () => {
    expect('error' in (await startCheckout('premium', 'month', reply(200, {})))).toBe(true);
    expect('error' in (await startCheckout('premium', 'month', reply(200, { url: 'javascript:alert(1)' })))).toBe(true);
    expect('error' in (await startCheckout('premium', 'month', reply(200, { url: 'http://evil.example' })))).toBe(true);
  });
});

describe('openBillingPortal', () => {
  it('returns the portal URL, or an error message', async () => {
    expect(await openBillingPortal(reply(200, { url: 'https://billing.stripe.com/p/session/x' }))).toEqual({ url: 'https://billing.stripe.com/p/session/x' });
    expect(await openBillingPortal(reply(404, { error: 'No subscription found' }))).toEqual({ error: 'No subscription found' });
  });
});
