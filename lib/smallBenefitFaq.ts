/** Visible FAQ and FAQPage JSON-LD come from the same items, so structured data only says what the page says. */
export const SMALL_BENEFIT_FAQ: { q: string; a: string }[] = [
  { q: 'Is the small benefit exemption €1,500 in 2026?', a: 'Yes. Up to 5 benefits, worth up to €1,500 in total.' },
  {
    q: 'Can my employer give me €1,500 in cash tax-free?',
    a: 'No. Cash, or a voucher that can be turned into cash, does not qualify.',
  },
  {
    q: 'I got 3 vouchers worth €600 each. Are they all tax-free?',
    a: 'No. The first two total €1,200, which is under €1,500. The third takes the total to €1,800, so the third is taxed in full.',
  },
  {
    q: 'Does a Christmas party or team meal count?',
    a: "It can. In Revenue's example, a €150 team meal was counted as one of Joe's 5 benefits.",
  },
  {
    q: 'Does unused allowance carry over to next year?',
    a: 'No. The limit is per tax year (January to December), and any unused amount does not carry over.',
  },
];

export function smallBenefitFaqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SMALL_BENEFIT_FAQ.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
