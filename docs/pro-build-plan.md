# MyIrishTax Pro build plan: hosted database, sign-in and Stripe

Status: draft plan, 13 Dec 2026, with the build status in section 1a added 14 Dec 2026. Written from the code on main `b4e3822`, a read-only look at the Vercel project's environment variable **names**, and the official pricing and terms pages cited in section 4 (read 13 Dec 2026; all prices are in USD unless a page says EUR, and can change). No account was created, nothing was spent, no DNS or Vercel setting was changed, and no secret value was read.

## 1. Summary

The Pro code (sign-in, saved calculations, CSV import, portfolio summary, Stripe checkout, webhook and portal) is written and tested, but it **cannot work in production today**:

1. **There is no database.** Production has no `DATABASE_URL`, and the Prisma schema is SQLite, which cannot run on Vercel's serverless functions.
2. **There is no way in.** #90 removed every public Sign in, Create account and pay link, and a test enforces that.
3. **Stripe has no keys or prices.** The routes exist and fail closed (503) until real keys and price ids are set.

Recommended path (details in section 5): **Neon Postgres (Free plan, an EU region, created through the Vercel Marketplace) + next-auth sign-in by Google OAuth first, email magic link second, and no passwords + Stripe test mode first, live mode only after the site owner's go-ahead.** Moving to Vercel Pro (or off Vercel) is a separate decision that must be made before charging anyone, because the Hobby plan is for non-commercial use only.

## 1a. Build status (14 Dec 2026): what is now built as draft code

Built on draft PR #128 (stacked on #124, flag off by default, no account needed to build or test). Remaining items from section 6A are listed after it.

| Step | Status | Where |
|---|---|---|
| 6A.2 Postgres schema and baseline migration | Built. Provider is postgresql with DATABASE_URL (pooled) and DIRECT_URL (migrations). Baseline migration applied and drift-checked against a local Postgres. *Not done:* SavedCalculation.data is still a String (JSON text), the Transaction table and extra indexes. | prisma/ |
| 6A.3 Shared Prisma client | Built. lib/db.ts used by all routes and by next-auth. The build runs prisma generate first and needs no database. | lib/db.ts, vercel.json |
| 6A.4 Google provider | Built, flag-gated by env: appears only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are both set. /auth/error added. *Not done:* email magic link, removing Credentials and the signup route, /auth/logout. | lib/auth/ |
| 6A.5 Save calculation | Built for the capital gains tax calculator (supported results only) into /dashboard/calculations with open, hide and delete. *Not done:* contractor, redundancy and PAYE pages. | components/auth/SaveCalculationButton.tsx |
| Plan limits | Enforced as they already existed: FREE or inactive 403, Premium 10, Professional 999 (400). Plan is read from the database on every save. Imported trades do not count. | lib/billing/limits.ts |
| 6A.7 Stripe test-mode config | Built. Price IDs from STRIPE_PRICE_ID_PREMIUM and STRIPE_PRICE_ID_PROFESSIONAL; missing or ambiguous config fails closed; a live key is ignored unless STRIPE_LIVE_MODE_APPROVED=true (the site owner's switch). Webhook signature tests use Stripe's own generateTestHeaderString and constructEvent. *Not done:* processed-event-id idempotency, checkout.session.completed replay against Stripe fixtures. | lib/billing/plans.ts |

Verified locally on the box (Postgres 19 beta from the embedded-postgres npm package; a normal Postgres 16 or 17 container or Neon is the target):

- 74 suites, 767 tests pass; tsc clean; lint 0 errors; build passes flag on and off (Next.js 16.4.3 stops the first build on its security-upgrade notice, the retry builds).
- A real-Postgres integration suite (TEST_DATABASE_URL, skipped in CI) passes 5/5: FREE blocked, Premium stops at 10, imports excluded, users kept apart, delete frees a slot, a signed Stripe test webhook upgrades the account and a cancellation webhook downgrades it.
- HTTP end to end against next start with the flag on: sign up, sign in, FREE save refused (403), signed-out refused (401), bad webhook signature refused (400), signed test webhook upgrades to Premium, save succeeds (200), list, open, delete. With the flag off the home page, the CGT calculator and /auth/login contain no account, save or Google UI.

Still open from 6A: Transaction table and CSV import rewrite (6A.6), GDPR delete-my-data endpoints, webhook idempotency, save buttons on the other calculators, legal copy drafts (6A.8), plan-page rewrite (6A.9). Section 6B is unchanged and is the list of what only the site owner can do; the short version is below.

**Remaining owner-only steps to switch Pro on:** (1) create the Postgres database and put DATABASE_URL and DIRECT_URL in Vercel, then run prisma migrate deploy once; (2) create the Google OAuth client and set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET; (3) Stripe account, two prices, webhook endpoint, then STRIPE_SECRET_KEY (test first), STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_ID_PREMIUM, STRIPE_PRICE_ID_PROFESSIONAL; (4) decide the Vercel Hobby non-commercial question before charging; (5) approve prices, plan wording and legal copy; (6) set NEXT_PUBLIC_ACCOUNTS_ENABLED and NEXT_PUBLIC_STRIPE_ENABLED; live Stripe (STRIPE_LIVE_MODE_APPROVED) last and only by the site owner.

## 2. Current state (from code, main `b4e3822`)

### Database
- `prisma/schema.prisma`: `datasource db { provider = "sqlite"; url = env("DATABASE_URL") }`. Models: `User` (with subscription fields), `Account`, `Session`, `VerificationToken`, `SavedCalculation`. The header comment says "easy migration to PostgreSQL later".
- There is **no `prisma/migrations` folder**. Only `schema.prisma` exists, so there is no migration history to apply.
- `vercel.json` builds with `DATABASE_URL=file:./dev.db npx prisma@5.22.0 generate && next build`, while `package.json` pins `prisma` and `@prisma/client` at 6.19.3 and runs `prisma generate` on `postinstall`. The build only needs a placeholder URL to generate the client. The 5.22 vs 6.19.3 mismatch should be removed when moving to Postgres.
- Vercel project environment variable **names** (read-only list; values not read): `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `NEXT_PUBLIC_STRIPE_ENABLED` (production and preview, all stored as sensitive). There is **no `DATABASE_URL`**, no `STRIPE_SECRET_KEY`, no `STRIPE_WEBHOOK_SECRET` and no `STRIPE_PRICE_ID_*`. The value of `NEXT_PUBLIC_STRIPE_ENABLED` was not read; it is harmless on its own because `isCheckoutConfigured` (`lib/billing/plans.ts`) also needs a real secret key.
- Consequence: in production any code path that touches Prisma (sign-in, signup, save, import, portfolio summary, webhook) fails at query time. This matches the #90 description ("production has no DATABASE_URL, so these flows do not work today anyway").
- `PrismaClient` is constructed separately in seven modules (`lib/auth/authOptions.ts` and the signup, save, calculations/[id], import, summary and webhook routes). On serverless with a pooled Postgres this should become one shared client.

### Sign-in (next-auth v4)
- `lib/auth/authOptions.ts`: `PrismaAdapter`, JWT sessions, a single **Credentials** provider (email + bcrypt password), pages `/auth/login`, `/auth/logout` (no page exists), `/auth/error` (no page exists). The `jwt` callback re-reads the plan from the database at sign-in and on `update()`; the browser can never set its own plan (`tests/unit/authSubscriptionRefresh.test.ts`).
- `app/api/auth/signup/route.ts`: creates a user with a bcrypt hash. There is no email verification, no rate limit and no bot protection.
- Pages: `app/auth/login/page.tsx`, `app/auth/signup/page.tsx`. No password reset exists.
- No Google, email or other provider is configured. `NEXTAUTH_URL` and `NEXTAUTH_SECRET` are already set in Vercel.

### What #90 removed, and the test that enforces it
- PR #90 (merged 11 Oct 2026, `41e8791`): removed `<UserNav>` from `components/NavBar.tsx` (desktop and mobile), `<FooterAccountLinks>` from `app/layout.tsx`, the "Sign in to save calculations and export PDFs" line and the Save Calculation / Export PDF buttons from `app/contractor-calculator/ContractorCalculatorClient.tsx` (those two buttons had **no click handlers**), and the `/portfolio` link from `app/exit-tax-ireland/page.tsx`. Routes and components were kept, just unlinked.
- `tests/unit/headerFooter.test.ts` asserted: NavBar has no `UserNav`, layout has no `FooterAccountLinks`, contractor page has no `/auth/login`, "Save Calculation" or "Export PDF", exit-tax page has no `href="/portfolio"`; and no `.tsx` file outside `app/auth|dashboard|portfolio|api` and `components/auth|paywall|FloatingAIChat` links to `/auth`, `/dashboard`, `/portfolio`, `/pricing` or `/api/stripe`.
- Reversing this rule is the site owner's decision. Draft PR #124 mounts the entry points again only through components that render nothing unless `NEXT_PUBLIC_ACCOUNTS_ENABLED=true` (off by default), and updates the first test accordingly; the second test is untouched.

### Saved calculations
- Model `SavedCalculation { id, userId, name, type, data String, createdAt, updatedAt }`, `@@index([userId])`, cascade delete with the user. `data` is a JSON **string**.
- `app/api/calculations/save` (POST/GET) and `app/api/calculations/[id]` (GET/DELETE): session required, rows always filtered by `session.user.id`. POST needs a paid tier (`FREE` is refused), caps at 10 (Premium) or 999 (Professional), and only accepts types `PAYE | REDUNDANCY | RENTAL | CONTRACTOR | FULL_RETURN`.
- **Gaps:** nothing in the UI calls POST (no working Save button anywhere); `/dashboard` links to `/dashboard/calculations`, which **did not exist (404)** (draft PR #124 adds it behind the flag); `GET /api/calculations/save` also lists `INVESTMENT_IMPORT` rows; the `/dashboard` "Recent Calculations" panel is static text.
- `app/api/pdf/generate` (paid tier) and `app/api/ai/chat` (Professional only, needs `OPENAI_API_KEY`) exist; `FloatingAIChat` is not mounted anywhere. Both are out of scope for the first Pro release.

### CSV import and portfolio (#116)
- `app/api/portfolio/import` (POST, Professional + active): parses the CSV with `lib/csvParsers/exchangeParsers` and stores **all transactions as one JSON blob** in `SavedCalculation` with `type = 'INVESTMENT_IMPORT'` (the code comment says a dedicated Transaction table is wanted).
- `app/api/portfolio/summary` (GET, #116): session + Professional + active, `userId` taken from the session, reads `INVESTMENT_IMPORT` rows, builds the summary in `lib/portfolio/summary.ts` (no schema change). Limits stated in that file: Trading 212 market buy/sell rows in EUR only, FIFO matching, no live prices, CGT from `calculateCGT` (31% from 7 Oct 2026 flagged provisional, 33% before, €1,270 exemption). It returns 401 unauthenticated today (verified on the live site in the #115-#117 change log).
- `app/portfolio/page.tsx` redirects signed-out visitors to `/auth/login` and shows the error states from #116.

### Stripe (#117)
- `lib/billing/plans.ts` reads everything from the environment, never from code. **Needed:** `NEXT_PUBLIC_STRIPE_ENABLED=true`, `STRIPE_SECRET_KEY` (`sk_...`), `NEXTAUTH_URL` (https or localhost), `STRIPE_WEBHOOK_SECRET` (`whsec_...`), `STRIPE_PRICE_ID_PREMIUM`, `STRIPE_PRICE_ID_PROFESSIONAL`; optional `STRIPE_PRICE_ID_PREMIUM_YEARLY` and `STRIPE_PRICE_ID_PROFESSIONAL_YEARLY`. Placeholder values (containing "...") are treated as unset.
- `POST /api/stripe/checkout`: 503 until configured, then needs a signed-in session, validates plan and interval, refuses an already-active same or higher plan (409), creates a subscription Checkout Session with `client_reference_id` = user id and returns its URL. Success and cancel URLs go to `/dashboard/subscription`.
- `POST /api/stripe/webhook`: **fails closed** (503) without a real secret and key; verifies the signature; handles `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`; only prices listed in the env change a tier; returns 500 on a database error so Stripe retries.
- `POST /api/stripe/portal`: needs a session with a `stripeCustomerId`; sends the user to Stripe's billing portal and back to `/dashboard/subscription`.
- Prices shown on `/dashboard/subscription` (€9.99 and €24.99 a month, €79 and €199 a year, "7-day money-back guarantee", "priority support") are **not backed by any Stripe price**; draft PR #119 flags or removes the unverified claims.
- The paywall CTA (`components/paywall/CgtProCta.tsx`) only renders when `NEXT_PUBLIC_STRIPE_ENABLED=true`.

### Other Pro dependencies
- Hosting: the Vercel Hobby plan (see 4.4). Cloudflare Workers drafts #91/#92 are marked do-not-merge; Prisma and next-auth on Workers would need their own investigation.
- Consent and analytics drafts #118 (AdSense / Consent Mode v2) and #121 (GA4) share `app/layout.tsx` and `.env.example` with #124; expect trivial merge conflicts, not logic conflicts.
- Legal pages: `/privacy` and `/cookies` do not mention accounts, stored data, a database host, Stripe or retention. They must be updated before accounts go live.

## 3. Gaps (what stops Pro working end to end)

| # | Gap | Where | Needs the site owner? |
|---|-----|-------|-----------|
| G1 | No hosted database; schema is SQLite; no migrations | `prisma/schema.prisma`, Vercel env | Yes: create the database account |
| G2 | No way to sign in (entry points hidden, Credentials only, no reset or verification) | #90, `authOptions.ts` | Yes for the provider accounts and the go-live decision |
| G3 | No Stripe account keys, products, prices, webhook endpoint or portal config | `lib/billing/plans.ts` | Yes (accounts, secrets, live mode) |
| G4 | No real Save button; `/dashboard/calculations` 404 | contractor page, dashboard | No (buildable as draft; #124 covers the page) |
| G5 | CSV import blob in `SavedCalculation.data` (size, privacy, no delete-my-data tool) | import route | No (design and build as draft) |
| G6 | Unverified plan claims and prices on the plan page | subscription page | Prices are the site owner's call |
| G7 | Privacy, cookie and terms text silent about accounts, payments, retention | `app/privacy`, `app/terms` | Wording review by the site owner |
| G8 | Hobby plan is non-commercial | Vercel terms | Yes: plan or host decision |
| G9 | Signup has no email verification, rate limit or bot check | signup route | No (goes away if passwords are dropped) |
| G10 | One `PrismaClient` per module; Prisma version mismatch in `vercel.json` | many files | No |

## 4. Options with current official free-tier limits

All figures below are quoted from the cited page on 13 Dec 2026. Anything not on a page is not stated here.

### 4.1 Hosted Postgres at EUR 0

| | Neon (Free) | Supabase (Free) | "Vercel Postgres" |
|---|---|---|---|
| Source | https://neon.com/pricing | https://supabase.com/pricing | https://vercel.com/docs/storage |
| Limits quoted | 100 projects; 100 CU-hrs per month per project; 1 GB storage per project; 5 GB egress per project; up to 2 CU (8 GB RAM); "no time limits and no credit card required"; scale to zero after 5 minutes inactive; history/instant restore "up to 6 hours or 1 GB of data changes"; 1 snapshot | 500 MB database; 5 GB egress; 50,000 monthly active users; shared CPU, 500 MB RAM; **limit of 2 active projects; "Free projects are paused after 1 week of inactivity"**; community support | Vercel's storage docs list Postgres as a **Marketplace** service from providers such as Neon and Supabase, injected into the project as environment variables. There is no separate Vercel-owned Postgres plan on that page. |
| Paid step up | Launch: usage-based ($0.106 per CU-hr, $0.35 per GB-month, history up to 7 days); the page shows "typical spend $15/mo" for an intermittent 1 GB workload | Pro from $25/month (8 GB disk, daily backups kept 7 days) | Billed by the provider; Neon via Vercel is billed through Vercel |
| EU data location | Regions include AWS Europe (Frankfurt) `aws-eu-central-1` and Europe (London) `aws-eu-west-2` (https://neon.com/docs/introduction/regions). No Ireland region is listed. | Offers a Europe general region (Frankfurt) and specific regions including West EU (Ireland) (https://supabase.com/docs/guides/platform/regions). Their page notes a region is a data-location control, "not proof of regulatory compliance". | Via the chosen provider |
| Fit | Good for a small paid app: no pause, scale-to-zero cold start on first request after 5 idle minutes, no scheduled backups listed for Free | **Poor for production on Free**: paused after a week idle | Same as Neon if Neon is chosen |
| Prisma | Pooled and direct connection strings; use the pooled URL for the app and the direct URL for migrations (https://neon.com/docs/guides/prisma) | Works with Prisma (not re-verified here) | Same as Neon |

Other Neon items seen on its pricing page: Free includes "Managed Better Auth" (an alternative to next-auth; not recommended here because it would replace working next-auth code).

### 4.2 Sign-in with next-auth v4

| | Email magic link | Google OAuth |
|---|---|---|
| How | next-auth Email provider; user clicks a link sent to their inbox (https://next-auth.js.org/providers/email). The docs state a database is required to use it. | next-auth Google provider (https://next-auth.js.org/providers/google); the user picks a Google account |
| Extra account | An email sender. Resend Free: 100 emails/day and 3,000/month, 3 verified domains, 30-day data retention (https://resend.com/pricing, https://resend.com/docs/knowledge-base/account-quotas-and-limits). Any SMTP service also works. | A Google Cloud project and OAuth consent screen (Google's production checklist: https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance). Google does not charge for sign-in; the page quoted shows no price. |
| DNS | Sending from `myirishtax.com` needs the provider's SPF/DKIM DNS records on the domain (a DNS change; escalation path via Hostinger) | None |
| Passwords | None stored | None stored |
| Reach | Everyone with an email address | Only people with a Google account |
| Risk | Deliverability, and the free cap (100/day) if a CGT-deadline rush hits | Redirect-URI and consent-screen setup; no fallback for non-Google users |

Keep the existing Credentials provider? Not recommended: it makes the site hold password hashes and needs verification, reset and rate-limit work (G9). With no production users yet, nothing needs migrating.

### 4.3 Stripe (no monthly fee is quoted for Payments)
https://stripe.com/ie/pricing lists, for Ireland: **1.5% + €0.25** for standard EEA cards and 2.5% + €0.25 for UK cards; Billing "Subscriptions" **0.7% of subscription volume** (payments pricing applies separately; whether Checkout subscriptions incur it should be confirmed in the Stripe dashboard); and "Managed Payments" (merchant of record that handles indirect tax compliance) at 3.5% per successful transaction plus payments pricing. There is no cost until a customer pays. VAT treatment of the plans is a decision for the site owner to take with a qualified adviser; this plan makes no tax claim about it.

### 4.4 Hosting: the Vercel Hobby question
Vercel's Terms of Service, section 4 (https://vercel.com/legal/terms): "You shall only use the Services under a Hobby plan for your personal or non-commercial use." A paid subscription product and ads are commercial use. The Hobby plan page (https://vercel.com/docs/plans/hobby) says Pro seats are $20 per user per month. Vercel's fair-use page (https://vercel.com/docs/limits/fair-use-guidelines) lists ecommerce sites and functions that query databases as fair use, but that is separate from the Terms' non-commercial clause. Options: (a) upgrade the team to Pro before charging anyone, (b) move hosting (the Cloudflare drafts exist and would need Prisma/next-auth checking), (c) keep the site free and ad-free until one of these is chosen. This is the site owner's call; the free site as it is today is not affected by this plan.

## 5. Recommended path

1. **Database:** Neon Free, EU region (Frankfurt), created through the Vercel Marketplace integration so the connection strings land in Vercel as environment variables (pooled `DATABASE_URL`, direct URL for migrations). Upgrade to Launch before taking real payments, because Free has only a 6-hour restore window and lists no scheduled backups, and the service will hold paid customers' data.
2. **Sign-in:** Google OAuth first (no DNS, no email quota, no passwords). Add email magic link (Resend or SMTP) as a second provider once the site owner approves the DNS records. Remove Credentials and the signup route when the new providers work.
3. **Stripe:** build and test everything in **test mode** (test keys, a test webhook endpoint on a preview deployment). Live mode only after the site owner: business and tax details, live products and prices, the portal configuration and the plan wording.
4. **Hosting plan:** decide Pro vs move vs stay free **before** switching Stripe to live mode and before turning ads on.
5. **Go-live switch:** the flag from draft PR #124 (`NEXT_PUBLIC_ACCOUNTS_ENABLED`, off) plus `NEXT_PUBLIC_STRIPE_ENABLED`, flipped in Vercel by the site owner.

## 6. Ordered build steps

### A. Can build now as drafts (no account, no secret, no spend)
1. **Done: #124** accounts flag (footer links, header menu, `/dashboard/calculations`), off by default.
2. Postgres-ready schema: switch `provider` to `postgresql`, add `directUrl`, change `SavedCalculation.data` to `Json`, add a `Transaction` table (user, exchange, day, symbol, side, quantity, total, source row hash) and an import record, add indexes, and generate the first migration. Develop and test against a local Postgres in a container on the box (no hosted account needed).
3. One shared Prisma client module (`lib/db.ts`) replacing the per-file `new PrismaClient()`; align the Prisma version in `vercel.json` and `package.json`.
4. Provider-agnostic next-auth config: Google provider and Email provider added **only when their env vars exist**, Credentials removed behind a flag; `/auth/error` and `/auth/logout` pages; tests with mocked providers.
5. Real **Save calculation** button on the contractor, redundancy and PAYE pages calling `POST /api/calculations/save`, shown only when accounts are enabled and the tier allows it; a working `/dashboard/calculations` with open/delete (list and delete exist in #124).
6. CSV import: write to the new `Transaction` table, size and row limits, de-duplication on re-import, "delete all my imports" and "delete my account and data" endpoints (needed for GDPR, see section 8).
7. Stripe test-mode harness: scripted checkout, webhook replay and portal tests against Stripe's test fixtures (mocked), idempotent webhook handling (store processed event ids), and the cancel and past-due paths.
8. Legal copy drafts: `/privacy`, `/cookies`, `/terms` sections for accounts, payments, retention and processors (Neon, Google, Stripe, Resend), written under the MyIrishTax brand and held as drafts for the site owner's review.
9. Plan-page rewrite using the real prices once the site owner sets them (builds on #119).

### B. Needs the site owner (park as one-liners; do not chase)
1. Create the database: Vercel Marketplace Neon integration or a Neon account; choose region (Frankfurt); decide Free now vs Launch at first paid customer.
2. Create the Google Cloud OAuth client and consent screen (the site owner's Google account); supply client id and secret as Vercel env vars (never in chat).
3. If magic link: choose Resend or other SMTP, and approve the SPF/DKIM DNS records on `myirishtax.com` (DNS change via the Hostinger escalation path).
4. Stripe: create or confirm the Stripe account (Irish business details, bank account), create products and prices, decide prices and billing intervals, create the webhook endpoint and portal configuration, and supply `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_*` as Vercel env vars. Live mode switch is the site owner's alone.
5. The Vercel Hobby commercial-use decision (4.4): upgrade to Pro, move hosting, or stay free.
6. Reverse the "no sign-in or pay links" rule from #90 (flip `NEXT_PUBLIC_ACCOUNTS_ENABLED`), and approve the privacy, cookie and terms wording.
7. Approve prices and what each plan includes; the current €9.99/€24.99 and €79/€199 figures and the guarantee/priority-support claims are unverified.
8. VAT and invoicing approach for subscription sales (with a qualified adviser).

## 7. Test plan

- **Unit (no network):** keep and extend the existing suites (`authSubscriptionRefresh`, `stripe*Route`, `billingPlans`, `portfolioSummary*`, `headerFooter`, `accountsFlag`). Add: flag-off snapshot (no sign-in text in static HTML), provider-selection by env, `Json` round-trip for saved calculations, Transaction import de-duplication, ownership checks (a user can never read or delete another user's rows), webhook idempotency.
- **Database:** run migrations and the integration tests against a throwaway Postgres container in CI; run `prisma migrate diff` to fail on schema drift.
- **Stripe:** test-mode only; webhook signature, replay, out-of-order events (subscription update before checkout completion), cancel, past due, and "unknown price ignored".
- **End to end on a preview deployment** (Vercel preview with test keys, never production): sign in, save a calculation, import a sample CSV, open /portfolio, buy in test mode, see the tier change, open the portal, cancel.
- **Regression:** with the flag off, production pages must be byte-for-byte free of account UI and no new network request may appear; the existing personal-name and wording scans must stay green.
- **Accessibility and mobile:** sign-in, save and portfolio pages checked at 360 px wide and by keyboard.

## 8. Risks

- **GDPR and data location:** accounts add personal data (email, name, saved figures, imported transactions). Needs: a lawful basis and processor list in the privacy page, EU-region storage (a region is a location control, not proof of compliance, per Supabase's own page), data processing terms with each processor, and tested access, export and delete paths.
- **Tax-data sensitivity:** imported trades and income figures are financial data. Minimise what is stored (only the fields the CGT calculation needs), never log request bodies, encrypt in transit (provider default) and consider field-level encryption for imports; cap upload size and rows.
- **Retention:** no retention rule exists. Propose and state one (for example delete imports on request and on account deletion; delete inactive accounts after a stated period). Keep Stripe records as the law requires; that period needs advice and is not asserted here.
- **Backups and recovery:** Neon Free lists a 6-hour restore window and one snapshot; paying customers need Launch (history up to 7 days; scheduled backups are listed as a paid item) before live mode.
- **Account takeover and abuse:** drop passwords; add rate limiting on sign-in; verify email ownership (magic link does this by design).
- **Payments:** webhooks must stay fail-closed; use Stripe test keys outside production only; never log keys or webhook payloads; keep a manual tier-override procedure for support cases.
- **Terms of service:** Vercel Hobby non-commercial clause (4.4); AdSense and Hobby conflict is already noted in `lib/ads.ts`.
- **Tax accuracy:** the portfolio summary only covers Trading 212 EUR market buys and sells and has no live prices; the 31% CGT rate is provisional until the Finance (No. 2) Bill is enacted; the wash-sale window used in the engine has not been checked against Revenue's rules. Do not market it as a full CGT return.
- **Cold starts:** Neon Free scales to zero after 5 minutes idle; the first sign-in after a quiet period will be slower.
- **Merge friction:** #118, #121 and #124 edit `app/layout.tsx` and `.env.example`; merge in a fixed order and re-run tests.

## 9. Rough effort estimate (agent build time, excluding waiting for the site owner)

| Item | Estimate |
|---|---|
| A2 Postgres schema, migration, Transaction table, local DB tests | 1 to 1.5 days |
| A3 shared Prisma client and version alignment | 0.25 day |
| A4 next-auth Google + Email providers, Credentials removal, error/logout pages | 1 day |
| A5 Save button, saved-calculations page polish | 1 day |
| A6 CSV import to Transaction table, delete my data endpoints | 1.5 days |
| A7 Stripe test-mode harness and webhook idempotency | 1 day |
| A8 legal copy drafts | 0.5 day |
| Preview end-to-end run and fixes after the site owner supplies accounts | 1 to 1.5 days |
| **Total** | **about 7 to 8 working days of build time**, plus the site owner's account set-up and approvals (section 6B) |

These are estimates, not commitments; the largest uncertainty is the Google/Stripe account set-up time on the site owner's side.
