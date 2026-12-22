# MyIrishTax Monetisation Playbook (new version)

Status: **Draft / Off by default** — zero commercial partners live, zero ads enabled, zero spend authorised.

This document defines the clean, reversible monetisation architecture for `myirishtax.com` so commercial hooks can be enabled only after explicit owner sign-off, without compromising calculator neutrality or user trust.

---

## 1. High-intent affiliate & CPL partner slots (flag-gated)

Three high-intent calculator and guide pages now carry a single dormant `<SponsoredPartnerSlot />` mount:

| Slot ID | Mounted route(s) | Intended partner category |
| --- | --- | --- |
| `sia-broker` | `/savings-and-investment-account-ireland` | Regulated Irish/EU investment brokers & SIA/investment account providers |
| `cgt-filing` | `/cgt-december-disposals-31-january` (and reusable on `/capital-gains-tax-calculator`) | Irish tax filing / CGT return preparation services |
| `pension-avc` | `/effective-tax-rate-ireland` | Irish pension, PRSA, and AVC providers or regulated financial brokers |

### How the gate works
- **Feature flag:** `isSponsorSlotsEnabled()` in `lib/monetization.ts` reads `process.env.NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED === "true"`. It is strictly `false` by default.
- **Offer registry:** `APPROVED_PARTNER_OFFERS` in `lib/monetization.ts` is intentionally empty (`[]`) until real commercial agreements are signed and approved by the site owner.
- **URL validation:** `getApprovedOffersForSlot()` only returns offers whose `slot` matches and whose `href` parses as a valid `https:` URL.
- **Zero footprint while off:** `components/SponsoredPartnerSlot.tsx` returns `null` whenever the flag is off OR no approved offers exist for that slot. No empty wrapper, no placeholder card, and zero layout shift are rendered in production.

### Disclosure & editorial neutrality rules (ASAI / CCPC / FTC)
- Every rendered slot displays a prominent **`Sponsored partner`** label alongside **`Sponsored — independent of our calculator results`**, plus any partner-specific disclosure string required by the partner agreement.
- Every outbound partner link uses `rel="sponsored noopener noreferrer"` and `target="_blank"`.
- Calculator math, statutory Revenue/Department of Finance figures, and plain-English guidance never change based on commercial relationships.
- Free official Revenue pathways (e.g. Revenue myAccount / ROS) remain primary and unobstructed.
- Never claim that an external firm or professional body built, reviewed, or endorsed the calculators.

---

## 2. Direct Pro / paid export path (parked until owner go-ahead)

Alongside partner slots, the cleanest direct-to-user revenue path builds on the existing parked Pro/export work (referenced in parked items `#124` / `#128`):

- **Core calculators stay free:** Standard PAYE, USC, PRSI, CGT, Budget 2027, Effective Tax Rate, and SIA calculators remain 100% free with no login wall.
- **Optional paid utility exports:**
  - **Multi-disposal CGT PDF pack:** Consolidate multiple share/crypto/property disposals across Jan–Nov and December payment windows into a structured summary PDF.
  - **Form CG1 / ROS prep worksheet:** Clean line-by-line working sheet users can keep for their own records or hand to their own tax adviser.
  - **Saved comparison scenarios:** Save and re-open multi-year PAYE / pension AVC / SIA vs ETF exit-tax scenarios.
- **Status:** Parked. Do not enable Stripe live checkout, paid plans, or Vercel Pro upgrades until the site owner explicitly approves pricing, terms, and launch timing.

---

## 3. Owner-approval checklist (required before enabling anything)

Before flipping `NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED` to `true` in production:

1. **Commercial agreement:** Signed affiliate, CPL, or fixed-fee sponsorship agreement in place with each named partner.
2. **Regulatory & compliance check:** Confirm the partner holds any required Central Bank of Ireland / EU authorisation for regulated investment or pension products, and approve exact partner-mandated risk warnings in `offer.disclosure`.
3. **Verified tracking URLs:** Populate `APPROVED_PARTNER_OFFERS` in `lib/monetization.ts` via a reviewed PR with live, verified `https://` partner URLs (no shortened or unverified redirects).
4. **Disclosure review:** Confirm `Sponsored partner` badge, `Sponsored — independent of our calculator results` notice, and `rel="sponsored noopener noreferrer"` render cleanly on desktop and mobile in a Vercel preview deployment.
5. **Staging sign-off:** Test the preview deployment with `NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED=true` and verify zero layout shift and zero regressions across `npm test`, `npm run lint`, and `npm run build`.
6. **Production flip:** Site owner sets `NEXT_PUBLIC_SPONSOR_SLOTS_ENABLED=true` in Vercel production environment variables and verifies live pages. To roll back instantly, remove or set the env var to `false` and redeploy.
