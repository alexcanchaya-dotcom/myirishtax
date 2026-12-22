import fs from 'fs';
import path from 'path';

// new version: inbound internal links into the two flagship pages
const root = path.join(__dirname, '..', '..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
const SIA = '/savings-and-investment-account-ireland';
const ETR = '/effective-tax-rate-ireland';

describe('SEO inbound links (new version)', () => {
  it.each([
    ['components/NavBar.tsx', [SIA, ETR]],
    ['app/layout.tsx', [SIA, ETR]],
    ['components/RelatedCalculators.tsx', [SIA, ETR]],
    ['app/HomeClient.tsx', [SIA, ETR]],
    ['app/exit-tax-ireland/page.tsx', [SIA]],
    ['app/marginal-tax-rate-ireland/page.tsx', [ETR]],
    ['app/budget-2027/page.tsx', [SIA, ETR]],
  ])('%s links to flagship pages', (file, hrefs) => {
    const s = read(file as string);
    for (const h of hrefs as string[]) expect(s).toContain(h);
  });
  it('no personal names, phone numbers or ACCA claims in edited files', () => {
    for (const f of ['components/NavBar.tsx', 'app/layout.tsx', 'components/RelatedCalculators.tsx', 'app/HomeClient.tsx', 'app/exit-tax-ireland/page.tsx', 'app/marginal-tax-rate-ireland/page.tsx', 'app/budget-2027/page.tsx']) {
      const s = read(f);
      expect(s).not.toMatch(/Aleks|Canchaya|McAllen|\+353|ACCA/i);
    }
  });
});
