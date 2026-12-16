# Pro setup checklist (MyIrishTax)

Draft, 16 December 2026. For the site owner. This lists what has to exist before accounts, saved calculations and
paid plans can be switched on for draft PR #128 (stacked on draft PR #124). Nothing here has been done: no database,
Google client or Stripe account has been created, and no environment variable has been added or changed.

Every environment variable name below is copied from the code (`lib/auth/providers.ts`, `lib/billing/plans.ts`,
`lib/accounts.ts`, `lib/config/payments.ts`, `lib/db.ts`, `prisma/schema.prisma`). Values are never written in the
repository. Put values only in Vercel (Project, Settings, Environment Variables) or in a local `.env` file that is
git-ignored.

Legend:
- **[OWNER: sign-up]** needs the owner to create or use an account with an outside service.
- **[OWNER: cost]** may cost money, now or once limits are passed.
- **[OWNER: decision]** a choice only the owner can make.
- No mark: technical step that can be prepared by the team once the owner has supplied the accounts.

Both features stay off until their flags are set: `NEXT_PUBLIC_ACCOUNTS_ENABLED` (accounts, Google sign-in, saved
calculations) and `NEXT_PUBLIC_STRIPE_ENABLED` (card checkout). With them unset the public site is unchanged.

---

## 1. Postgres database

The Prisma schema uses PostgreSQL with two connection strings:
- `DATABASE_URL`: the pooled connection the app uses.
- `DIRECT_URL`: the direct (unpooled) connection the Prisma CLI uses for migrations.

On a database with only one connection string, set both to the same value.

1. **[OWNER: sign-up]** Create a Postgres database, for example Neon (Free plan, an EU region such as Frankfurt).
   Creating it through the Vercel Marketplace puts the connection strings into the Vercel project automatically.
   See `docs/pro-build-plan.md` on the `docs/pro-build-plan` branch (#125) for the provider comparison.
2. **[OWNER: cost]** Decide Free now versus a paid tier before real customers' data is held. The Free tier's restore
   window is short (see #125); paying customers need proper backups.
3. In Vercel, set `DATABASE_URL` and `DIRECT_URL` per environment:
   - **Preview:** point at a separate preview database or a separate Neon branch, never the production database, so
     preview tests cannot change real users' data.
   - **Production:** point at the production database.
   - **Development (local):** any local Postgres.
4. Apply the schema once per database, from a checkout of the #128 branch, with that database's strings in the shell:
   `npx prisma migrate deploy`
   This applies the committed baseline migration in `prisma/migrations/20261214000000_baseline`.
   Run it for the preview database and, separately, for production.
5. Check: the build itself needs no database (`vercel.json` runs `prisma generate && next build`).

## 2. Google sign-in

Google sign-in is added only when `NEXT_PUBLIC_ACCOUNTS_ENABLED=true` and both `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set (placeholder-looking values count as not set).

1. **[OWNER: sign-up]** In Google Cloud console, create or pick a project.
2. **[OWNER: sign-up]** Configure the OAuth consent screen: app name "MyIrishTax", support email, logo if wanted,
   the privacy policy and terms links on myirishtax.com, and the scopes `openid`, `email` and `profile`. Publish it
   (or add test users while it is in testing).
3. Create an OAuth client of type "Web application".
4. Add the authorised redirect URIs (the callback path is `/api/auth/callback/google`):
   - Local: `http://localhost:3000/api/auth/callback/google`
   - Preview: `https://<preview-deployment-host>/api/auth/callback/google`. Vercel preview URLs change per
     deployment and Google requires exact URIs, so either register a stable preview domain or test Google sign-in
     on one fixed preview URL.
   - Production: `https://www.myirishtax.com/api/auth/callback/google` (also add the bare
     `https://myirishtax.com/...` form if that host serves the site).
   Authorised JavaScript origins: the same hosts without the path.
5. In Vercel, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Preview and Production (and locally for testing).
6. Make sure `NEXTAUTH_URL` matches the host in use and `NEXTAUTH_SECRET` is set (both are already present in
   Vercel). `NEXTAUTH_URL` is also used for the Stripe return links.

Google sign-in does not link itself to an existing email-and-password account with the same email. See "Known gaps".

## 3. Stripe (test mode first)

1. **[OWNER: sign-up]** Create or open the Stripe account and stay in **test mode** (sandbox).
2. **[OWNER: decision]** Create two products with recurring prices: Premium and Professional. Decide monthly only,
   or monthly and yearly, and the amounts (see section 6).
3. Copy the price IDs into Vercel:
   - `STRIPE_PRICE_ID_PREMIUM`: monthly Premium
   - `STRIPE_PRICE_ID_PROFESSIONAL`: monthly Professional
   - `STRIPE_PRICE_ID_PREMIUM_YEARLY`: optional yearly Premium
   - `STRIPE_PRICE_ID_PROFESSIONAL_YEARLY`: optional yearly Professional
   Each price ID must be different. If the same ID is used for both tiers it is treated as ambiguous and buys nothing.
4. Set `STRIPE_SECRET_KEY` to the **test** secret key (`sk_test_...`). A live key (`sk_live_...`) is treated as not
   set unless `STRIPE_LIVE_MODE_APPROVED=true`, which is the owner's switch for live mode. Leave that unset.
5. Add a webhook endpoint in Stripe (test mode), URL `https://<host>/api/stripe/webhook`, for a preview deployment
   first, then production. Subscribe it to:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
6. Copy that endpoint's signing secret into `STRIPE_WEBHOOK_SECRET` (`whsec_...`). Without it the webhook refuses
   every request (503).
7. Optional: configure the Stripe customer portal (used by `/api/stripe/portal`) so customers can cancel.
8. `STRIPE_PUBLISHABLE_KEY` appears in `.env.example`, but the current code does not read it; it is not needed.
9. **[OWNER: cost]** Stripe charges per successful payment once live. There is no cost in test mode.

## 4. Feature flags

1. `NEXT_PUBLIC_ACCOUNTS_ENABLED=true`: turns on sign-in links, the account menu, saved calculations and Google
   sign-in. Set it only after the database (section 1) works and `prisma migrate deploy` has run, and on Preview
   first. It is a `NEXT_PUBLIC_` value, so changing it needs a redeploy.
2. `NEXT_PUBLIC_STRIPE_ENABLED=true`: turns on card checkout (already present in Vercel; checkout also needs a real
   `STRIPE_SECRET_KEY` and `NEXTAUTH_URL`). Turn it on only after section 3 is complete and tested in test mode.
3. Order: Preview with test keys, full end-to-end test, then Production. Live Stripe last.

## 5. End-to-end check on a preview (test mode)

- Sign up with email and password, sign in, sign out.
- Sign in with Google as a new user; sign in again with the same Google account (same user, no duplicate).
- Try Google with an email that already has a password account: expect the "already used" message on the login page.
- As a FREE user, saving a calculation is refused. Start checkout, pay with a Stripe test card, and check the plan
  changes after the webhook arrives. Save a calculation, then cancel in the portal and check the plan drops to FREE.

## 6. Owner-only decisions

- **[OWNER: decision] Pricing:** the amounts for Premium and Professional, monthly and yearly.
- **[OWNER: decision] VAT:** how VAT applies to subscription sales, and invoicing. This checklist makes no tax
  claim; take advice from a qualified adviser.
- **[OWNER: decision] Legal and terms copy:** `/privacy`, `/cookies` and `/terms` need sections for accounts,
  payments, data retention and processors (database host, Google, Stripe). Drafts should be written under the
  MyIrishTax brand and reviewed by the owner before publishing.
- **[OWNER: decision] [OWNER: cost] Vercel Hobby non-commercial terms:** Vercel's terms limit the Hobby plan to
  personal or non-commercial use; a paid subscription product is commercial. Options are upgrading to Pro (paid),
  moving hosting, or staying free. Decide before charging anyone.
- **[OWNER: decision] Merging:** merge #124 first, then #128. Both are drafts. Nothing is merged without the owner.
- **[OWNER: decision] Live mode:** setting `STRIPE_LIVE_MODE_APPROVED=true` and live keys, only after all of the above.

## 7. Known gaps

- **Google sign-in with an existing password account (OAuthAccountNotLinked).** By design, Google does not link
  into an existing email-and-password account with the same email. NextAuth sends that case to `/api/auth/error`,
  then `/api/auth/signin`, and finally to `/auth/login?...&error=OAuthAccountNotLinked`. The `/auth/error` page has
  a friendly message for it, but the user never lands there, and `/auth/login` ignored the `?error=` value, so the
  user saw no explanation. This branch now shows a friendly message on `/auth/login` for
  `?error=OAuthAccountNotLinked` (`lib/auth/signInError.ts`). Other `?error=` values on the login page still show
  no message.
- **Next.js security upgrade.** The first `npm run build` stops on Next.js's security-upgrade notice (the retry
  builds). The upgrade is kept separate from this PR: it is prepared on a separate local draft branch,
  `chore/nextjs-security-upgrade` (Next.js 16.4.3 to 16.5.2), which is not pushed and has no PR yet. When to publish
  and merge it is the owner's decision.
- **Not testable without real accounts and keys:** a real Stripe test checkout and portal, Stripe delivering
  webhooks to a deployment, Google's consent screen and real token exchange, and the Pro flow on the Vercel preview
  (which has no database and sits behind Vercel sign-in). Mocked tests cover these paths locally:
  `tests/unit/stripeMockedCheckoutAndWebhook.test.ts` and `tests/unit/googleSignInMockedCallback.test.ts`.
- **Duplicate webhooks.** The webhook keeps no record of processed event IDs. Repeating an event re-applies the same
  change, which gives the same result. A late repeat of `checkout.session.completed` re-reads the subscription from
  Stripe, so a subscription Stripe reports as cancelled is stored with status "cancelled" (saving stays locked),
  although the tier field is set from the price.
