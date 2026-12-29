# LinkLedger

LinkLedger connects advertisers and publishers for sponsored content partnerships. The current app includes basic role-based registration and authentication.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to a MySQL connection string. Set `SESSION_PASSWORD` to a random secret of at least 32 characters.
3. Generate the Prisma client with `npm run db:generate`.
4. Apply the checked-in migrations with `npm run db:migrate`.
5. Start the app with `npm run dev`.

Password-reset emails require `EMAIL_HOST`, `EMAIL_PORT`, `SMTP_USER`, and `SMTP_PASSWORD`. Reset links use the host and protocol serving the password-reset request (including trusted proxy `x-forwarded-host` and `x-forwarded-proto` headers). Set `APP_BASE_URL` to the canonical public origin as a fallback when the hosting proxy does not provide those headers. Restart the server after changing environment variables. Local development defaults to `http://localhost:3000` when no host is available.

## Notifications

Apply database changes with `npm run db:migrate` locally or `npm run db:deploy` in a deployed environment, then regenerate Prisma with `npm run db:generate`. Configure a strong `CRON_SECRET`, then schedule `GET /api/notifications/sweep` every five minutes with `Authorization: Bearer $CRON_SECRET`. The sweep sends due-order reminders, emails messages that remain unread for 30 minutes, and sends at most one shortlist-niche digest per advertiser per week. Automatic reminders require a scheduler in the hosting environment; the app does not run a background scheduler itself. Payment-capture notifications are sent from the payment webhooks. Refund emails are not sent.

Create the first admin only after the database migration is applied: set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 16 characters), then run `npm run db:seed:admin`. The seed refuses to promote an existing non-admin account and does not update an existing admin.

Advertiser and publisher accounts share the `User` table. Login sessions are stored in the database and protected by encrypted, HTTP-only cookies. Set a strong `SESSION_PASSWORD` in every production environment; the development fallback must never be used in production.

## Payments

Choose Razorpay or Stripe in the marketplace checkout. For Razorpay, use Test Mode first and configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID` in `.env`. Never expose `RAZORPAY_KEY_SECRET`.

Register `https://your-domain/api/webhooks/razorpay` in Razorpay and enable payment authorized, captured, failed, and refund events. Confirmation occurs only after provider payment capture validation. Duplicate and delayed webhooks are protected by provider event IDs.

For Stripe Checkout, configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `APP_BASE_URL`. Register `https://your-domain/api/webhooks/stripe` and enable `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`, `transfer.created`, and `transfer.reversed`. Keep all secret keys server-side.

## Stripe Connect withdrawals

Phase 2 uses Accounts v2 recipient accounts with Stripe-hosted Express onboarding. Before enabling it, activate Connect, enable Accounts v2 access, complete the platform profile in Stripe Workbench, enable Express onboarding for the platform country, and verify that Stripe supports the platform and account country. This implementation deliberately restricts connected publishers to the configured platform country; cross-border transfers require a separately approved Stripe flow and are not enabled here.

Configure `STRIPE_CONNECT_PLATFORM_COUNTRY` as the platform's ISO alpha-2 country code, `PUBLISHER_MINIMUM_WITHDRAWAL_AMOUNT` as a positive amount in major currency units, `STRIPE_CONNECT_WEBHOOK_SECRET` for connected-account snapshot events, and `STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET` for v2 thin account notifications. `STRIPE_SECRET_KEY` and `APP_BASE_URL` are also required. Do not expose any secret in browser code.

Register `https://your-domain/api/webhooks/stripe/connect` twice in Stripe Workbench: once for **Connected accounts** snapshot events `account.updated`, `payout.created`, `payout.updated`, `payout.paid`, `payout.failed`, and `payout.canceled`; and once for **Your account** v2 thin events `v2.core.account.updated` and `v2.core.account[configuration.recipient].capability_status_updated`. Put each endpoint's signing secret in its matching environment variable. The existing platform endpoint must also receive `transfer.created` and `transfer.reversed`.

The platform transfer and connected-account bank payout are separate Stripe operations. Wallet funds stay On-Hold until `payout.paid` confirms arrival at the bank. Connected accounts are configured for manual payouts; Stripe imposes country-specific maximum holding periods for manually scheduled funds. The app allows withdrawals only in the connected account's configured currency and only when Stripe lists that currency as a supported bank-payout currency for the account country. The configured minimum is interpreted in major units of the selected currency.

After updating environment variables, run `npx prisma migrate deploy`, `npx prisma generate`, restart the app, and test with Stripe test mode and Workbench. Stripe CLI currently does not forward v2 thin events, so verify account capability webhook handling with Stripe Workbench test events. Local testing also requires publicly reachable HTTPS webhook URLs (for example through a secure tunnel).

## Checks

- `npm run lint`
- `npx tsc --noEmit`
- `npx prisma validate`
