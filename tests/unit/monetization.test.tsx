import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  APPROVED_PARTNER_OFFERS,
  getApprovedOffersForSlot,
  isSponsorSlotsEnabled,
  SPONSOR_DISCLOSURE_LABEL,
  type PartnerOffer
} from '@/lib/monetization';
import { SponsoredPartnerSlot } from '@/components/SponsoredPartnerSlot';
import SavingsAndInvestmentAccountPage from '@/app/savings-and-investment-account-ireland/page';
import CgtDecemberDisposalsPage from '@/app/cgt-december-disposals-31-january/page';
import EffectiveTaxRateIrelandPage from '@/app/effective-tax-rate-ireland/page';

const SAMPLE_OFFER: PartnerOffer = {
  id: 'sample-sia-partner',
  slot: 'sia-broker',
  partnerName: 'Example Regulated Broker',
  headline: 'Compare Irish investment account fees',
  summary:
    'Review custody fees and ETF access before the 2027 Investment Account launches.',
  ctaLabel: 'Visit partner',
  href: 'https://partner.example.com/sia?ref=myirishtax',
  disclosure: 'We may earn a referral fee if you open an account via this link.'
};

describe('lib/monetization & SponsoredPartnerSlot', () => {
  const originalFlag = process.env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED;

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED = originalFlag;
    }
  });

  it('keeps sponsor slots strictly OFF by default and renders empty markup', () => {
    delete process.env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED;

    expect(isSponsorSlotsEnabled()).toBe(false);
    expect(isSponsorSlotsEnabled({ NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED: 'false' })).toBe(false);
    expect(isSponsorSlotsEnabled({ NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED: '1' })).toBe(false);
    expect(APPROVED_PARTNER_OFFERS).toEqual([]);

    const html = renderToStaticMarkup(
      <SponsoredPartnerSlot slot="sia-broker" offers={[SAMPLE_OFFER]} />
    );
    expect(html).toBe('');
  });

  it('renders empty markup when flag is ON but approved offers list is empty', () => {
    process.env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED = 'true';
    expect(isSponsorSlotsEnabled()).toBe(true);

    const htmlDefault = renderToStaticMarkup(
      <SponsoredPartnerSlot slot="sia-broker" />
    );
    expect(htmlDefault).toBe('');

    const htmlWrongSlot = renderToStaticMarkup(
      <SponsoredPartnerSlot
        slot="cgt-filing"
        enabled
        offers={[SAMPLE_OFFER]}
      />
    );
    expect(htmlWrongSlot).toBe('');
  });

  it('filters out non-HTTPS or malformed URLs in getApprovedOffersForSlot', () => {
    const badOffers: PartnerOffer[] = [
      { ...SAMPLE_OFFER, id: 'http-only', href: 'http://insecure.example.com' },
      { ...SAMPLE_OFFER, id: 'js-url', href: 'javascript:alert(1)' },
      { ...SAMPLE_OFFER, id: 'empty-url', href: '   ' },
      SAMPLE_OFFER
    ];

    const valid = getApprovedOffersForSlot('sia-broker', badOffers);
    expect(valid).toHaveLength(1);
    expect(valid[0].id).toBe('sample-sia-partner');
  });

  it('renders ASAI/FTC-compliant Sponsored card when flag is ON with approved offers', () => {
    const html = renderToStaticMarkup(
      <SponsoredPartnerSlot
        slot="sia-broker"
        enabled
        offers={[SAMPLE_OFFER]}
      />
    );

    expect(html).toContain('Sponsored');
    expect(html).toContain('Sponsored partner');
    expect(html).toContain(SPONSOR_DISCLOSURE_LABEL);
    expect(html).toContain('rel="sponsored noopener noreferrer"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain(SAMPLE_OFFER.disclosure);
    expect(html).toContain(SAMPLE_OFFER.ctaLabel);
    expect(html).toContain(
      'href="https://partner.example.com/sia?ref=myirishtax"'
    );
  });

  it('renders zero Sponsored partner markup on mounted pages while flag is OFF', () => {
    delete process.env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED;

    const pages = [
      renderToStaticMarkup(<SavingsAndInvestmentAccountPage />),
      renderToStaticMarkup(<CgtDecemberDisposalsPage />),
      renderToStaticMarkup(<EffectiveTaxRateIrelandPage />)
    ];

    for (const html of pages) {
      expect(html).not.toContain('Sponsored partner');
      expect(html).not.toContain('data-partner-slot');
    }
  });

  it('enforces guardrails: zero personal names, personal phone numbers, or ACCA claims across new files', () => {
    const filesToCheck = [
      'lib/monetization.ts',
      'components/SponsoredPartnerSlot.tsx',
      'docs/monetization-playbook-new-version.md',
      'tests/unit/monetization.test.tsx'
    ];

    const forbiddenPatterns = [
      new RegExp(['aleks', 'ander'].join(''), 'i'),
      new RegExp('\b' + ['al', 'eks'].join('') + '\b', 'i'),
      new RegExp(['can', 'chaya'].join(''), 'i'),
      new RegExp(['mc', 'allen'].join(''), 'i'),
      new RegExp(['85', '\s*760', '\s*4985'].join(''), 'i'),
      new RegExp('\b' + ['AC', 'CA'].join('') + '\b', 'i')
    ];

    for (const relPath of filesToCheck) {
      const fullPath = path.join(process.cwd(), relPath);
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const pattern of forbiddenPatterns) {
        expect(content).not.toMatch(pattern);
      }
    }
  });
});
