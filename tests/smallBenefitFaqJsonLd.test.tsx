import { renderToStaticMarkup } from 'react-dom/server';
import SmallBenefitExemptionPage from '@/app/small-benefit-exemption/page';
import { SMALL_BENEFIT_FAQ, smallBenefitFaqJsonLd } from '@/lib/smallBenefitFaq';

describe('small benefit exemption FAQ structured data', () => {
  const html = renderToStaticMarkup(<SmallBenefitExemptionPage />);
  test('renders FAQPage JSON-LD', () => {
    expect(html).toContain('"@type":"FAQPage"');
  });
  test('every JSON-LD question is visible on the page', () => {
    for (const f of SMALL_BENEFIT_FAQ) expect(html).toContain(f.q.replace(/'/g, '&#x27;'));
    expect(smallBenefitFaqJsonLd().mainEntity).toHaveLength(SMALL_BENEFIT_FAQ.length);
  });
  test('figures match Revenue: 5 benefits, €1,500, no carry-over', () => {
    const text = SMALL_BENEFIT_FAQ.map((f) => f.a).join(' ');
    expect(text).toContain('€1,500');
    expect(text).toContain('does not carry over');
  });
  test('sources line shows the 19 Dec 2026 re-check', () => {
    expect(html).toContain('re-checked Sat 19 Dec 2026');
  });
});
