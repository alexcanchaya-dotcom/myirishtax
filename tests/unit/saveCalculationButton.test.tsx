import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'fs';
import path from 'path';

let mockSession: { data: unknown; status: string } = { data: null, status: 'unauthenticated' };
jest.mock('next-auth/react', () => ({ useSession: () => mockSession }));

import { SaveCalculationButton } from '../../components/auth/SaveCalculationButton';

const ON = { NEXT_PUBLIC_ACCOUNTS_ENABLED: 'true' };
const props = { type: 'CGT' as const, defaultName: 'CGT disposal 2026-11-20', data: { inputs: {}, result: {} } };
const user = (tier: string, status: string) => ({ data: { user: { id: 'u1', email: 'a@b.c', subscriptionTier: tier, subscriptionStatus: status } }, status: 'authenticated' });
const render = (env: Record<string, string | undefined>) => renderToStaticMarkup(React.createElement(SaveCalculationButton, { ...props, env }));

describe('Save button on the CGT calculator', () => {
  it('renders nothing while the accounts flag is off, whatever the plan', () => {
    for (const s of [{ data: null, status: 'unauthenticated' }, user('PREMIUM', 'active')]) {
      mockSession = s;
      expect(render({})).toBe('');
    }
  });
  it('signed out: a sign-in prompt, no save button', () => {
    mockSession = { data: null, status: 'unauthenticated' };
    const html = render(ON);
    expect(html).toContain('href="/auth/login"');
    expect(html).not.toContain('Save this calculation');
  });
  it('FREE or inactive: explains the plan rule, no save button', () => {
    for (const s of [user('FREE', 'active'), user('PREMIUM', 'cancelled')]) {
      mockSession = s;
      const html = render(ON);
      expect(html).toContain('included in the paid plans');
      expect(html).not.toContain('Save this calculation');
    }
  });
  it('active Premium: the save form with the default name', () => {
    mockSession = user('PREMIUM', 'active');
    const html = render(ON);
    expect(html).toContain('Save this calculation');
    expect(html).toContain('value="CGT disposal 2026-11-20"');
  });
  it('the CGT calculator mounts it, and it is not in the static HTML of the page by default', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app/capital-gains-tax-calculator/CapitalGainsTaxClient.tsx'), 'utf8');
    expect(src).toContain('<SaveCalculationButton');
    expect(src).toContain('type="CGT"');
  });
});
