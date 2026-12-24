// Redundancy calculator accessibility regression (new version).
// /redundancy-calculator was the only MyIrishTax sitemap page without a <main> landmark.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import RedundancyCalculatorPage from '../../app/redundancy-calculator/page';

const html = renderToStaticMarkup(React.createElement(RedundancyCalculatorPage));

// Guardrail patterns built from pieces so this test file does not contain the strings.
const GUARDRAILS: Array<[string, RegExp]> = [
  ['personal name', new RegExp('ale' + 'ks', 'i')],
  ['personal name', new RegExp('ale' + 'ksander', 'i')],
  ['personal name', new RegExp('canc' + 'haya', 'i')],
  ['personal name', new RegExp('mca' + 'llen', 'i')],
  ['phone number', /\+?\s*353[\s.-]*\(?0?\)?[\s.-]*85[\s.-]*760[\s.-]*4985/],
  ['credential claim', new RegExp('\\bAC' + 'CA\\b')],
  ['credential claim', /\baccountants?\b/i],
  ['review claim', new RegExp('clinic' + 'ian', 'i')],
];

describe('/redundancy-calculator accessibility (new version)', () => {
  it('renders a <main> landmark', () => {
    expect(html).toMatch(/<main[\s>]/);
    expect((html.match(/<main[\s>]/g) || []).length).toBe(1);
    expect((html.match(/<\/main>/g) || []).length).toBe(1);
  });

  it('keeps the existing wrapper classes on the <main> element (no layout change)', () => {
    expect(html).toContain('<main class="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">');
  });

  it('renders exactly one <h1>', () => {
    expect((html.match(/<h1[\s>]/g) || []).length).toBe(1);
  });

  it('has zero personal names, phone numbers or accountant/credential claims', () => {
    const text = html.replace(/<[^>]+>/g, ' ');
    for (const [label, re] of GUARDRAILS) {
      expect({ label, hit: re.test(html) || re.test(text) }).toEqual({ label, hit: false });
    }
  });
});
