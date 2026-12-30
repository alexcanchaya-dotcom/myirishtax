import type { FaqItem } from '@/components/Faq';

/**
 * FAQ for /paye-refund-check (new version, from the January 2027 PAYE refund draft).
 * Plain text, built only from what the page says. Drives the visible FAQ and the page's only FAQPage JSON-LD.
 */
export const PAYE_REFUND_CHECK_FAQ: FaqItem[] = [
  {
    q: 'How far back can I claim a PAYE refund?',
    a: 'Up to 4 years. A return must be made within four years after the end of the tax year.',
  },
  {
    q: 'Does it cost anything?',
    a: 'No. You can claim it back from Revenue yourself, for free.',
  },
  {
    q: 'How long does the Statement of Liability take?',
    a: 'About five working days.',
  },
];
