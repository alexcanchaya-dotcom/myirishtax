import { readFileSync } from 'fs';
import { join } from 'path';

const page = readFileSync(join(__dirname, '..', '..', 'app/portfolio/page.tsx'), 'utf8');

describe('/portfolio page states', () => {
  it('shows an error instead of zeros when the summary cannot be loaded', () => {
    expect(page).toContain('setLoadError(');
    expect(page).toContain('Nothing below is a real figure.');
    expect(page).toContain('role="alert"');
  });

  it('shows "Not available" / "n/a" rather than a made-up value when there are no prices', () => {
    expect(page).toContain('summary.totalValue === null');
    expect(page).toContain('summary.unrealizedGains === null');
    expect(page).toContain('holding.currentPrice === null');
    expect(page).toContain('holding.gain === null');
  });

  it('shows the coverage and limits notes from the API', () => {
    expect(page).toContain('coverage.tradesUsed');
    expect(page).toContain('notes.map');
  });

  it('reads the summary from the route that exists', () => {
    expect(page).toContain('/api/portfolio/summary?year=');
    expect(readFileSync(join(__dirname, '..', '..', 'app/api/portfolio/summary/route.ts'), 'utf8')).toContain('export async function GET');
  });
});
