import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';
import { pathToFileURL } from 'url';

// new version: /tax-calculator and /salary-after-tax 404 on production.
// Both aliases should permanently redirect (308) to the canonical take-home calculator at /.

type Redirect = { source: string; destination: string; permanent: boolean };

const EXISTING: Array<[string, string]> = [
  ['/methodology.html', '/about'],
  ['/guides/prsi.html', '/'],
  ['/contractor-calculator-landing.html', '/contractor-calculator'],
  ['/index.html', '/'],
  ['/guides/usc.html', '/'],
  ['/about.html', '/about'],
  ['/data-sources.html', '/about'],
  ['/cookies.html', '/cookies'],
  ['/privacy.html', '/privacy'],
  ['/terms.html', '/terms'],
  ['/disclaimer.html', '/disclaimer'],
  ['/rental-calculator-landing.html', '/rental-calculator'],
  ['/guides/bik.html', '/small-benefit-exemption'],
  ['/guides/pension-tax-relief.html', '/'],
  ['/guides/rental-expenses.html', '/rental-calculator'],
  ['/refunds.html', '/terms'],
  ['/styleguide.html', '/'],
];

async function redirects(): Promise<Redirect[]> {
  const href = pathToFileURL(join(__dirname, '../../next.config.mjs')).href;
  // Load the ESM next.config.mjs through Node so the test imports the real config under Jest.
  const script = `const mod = await import(${JSON.stringify(href)}); const redirects = await mod.default.redirects(); process.stdout.write(JSON.stringify(redirects));`;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
  return JSON.parse(out) as Redirect[];
}

describe('PAYE alias redirects (new version)', () => {
  it.each(['/tax-calculator', '/salary-after-tax'])(
    '%s redirects permanently to /',
    async (source) => {
      const list = await redirects();
      const hit = list.find((r) => r.source === source);
      expect(hit).toBeDefined();
      expect(hit?.destination).toBe('/');
      expect(hit?.permanent).toBe(true);
    },
  );

  it('keeps every existing redirect intact', async () => {
    const list = await redirects();
    for (const [source, destination] of EXISTING) {
      const hit = list.find((r) => r.source === source);
      expect(hit).toEqual({ source, destination, permanent: true });
    }
    expect(list).toHaveLength(EXISTING.length + 2);
  });

  it('does not add a duplicate page for either alias', () => {
    const appDir = join(__dirname, '../../app');
    for (const alias of ['tax-calculator', 'salary-after-tax']) {
      expect(() => readFileSync(join(appDir, alias, 'page.tsx'))).toThrow();
    }
  });

  it('has zero personal names, phone numbers, or professional-status claims', async () => {
    const config = readFileSync(join(__dirname, '../../next.config.mjs'), 'utf8');
    const self = readFileSync(__filename, 'utf8');
    const blob = config + '\n' + self + '\n' + JSON.stringify(await redirects());
    const names = ['Al' + 'eks', 'Can' + 'chaya', 'Mc' + 'Allen'];
    for (const name of names) expect(blob.toLowerCase()).not.toContain(name.toLowerCase());
    expect(blob).not.toMatch(new RegExp('\\+' + '353'));
    const claims = ['AC' + 'CA', 'account' + 'ant', 'clinic' + 'ian'];
    for (const claim of claims) expect(blob.toLowerCase()).not.toContain(claim.toLowerCase());
  });
});
