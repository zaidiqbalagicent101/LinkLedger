# LinkLedger – Stripe Connect Payments & Publisher Payouts: Technical Handover

## 1. Project architecture

- Platform: LinkLedger
- Stack: Next.js, TypeScript, Prisma, MySQL, Stripe.
- Payment provider: Stripe Connect.
- Purpose: Advertisers pay the platform, and publishers receive their earnings through Stripe Connected Accounts and bank payouts.

## 2. Complete payment and withdrawal flow

1. Advertiser pays LinkLedger through Stripe.
2. Payment is collected by the platform's Stripe account.
3. After the work/order is completed and approved, the publisher can request a withdrawal.
4. Withdrawal request reserves the publisher's wallet funds.
5. Admin reviews requests through `/admin/payouts`.
6. Admin approves or rejects the request.
7. On approval, the backend creates a Stripe Transfer to the publisher's Connected Account.
8. When sufficient funds are available in the connected account, the backend can initiate a Stripe Payout to the publisher's external bank account.
9. Stripe sends webhook events to update the withdrawal lifecycle.
10. Withdrawal becomes `COMPLETED` only after a validated `payout.paid` event.

**Important distinction:**
- Transfer = Platform Stripe balance → Publisher's Connected Account.
- Payout = Publisher's Connected Account → Publisher's bank account.
- A successful transfer does not mean the publisher has received money in their bank.

## 3. Important application endpoints and files

| Endpoint / File | Responsibility |
|---|---|
| `/api/webhooks/stripe` | Main platform Stripe webhook |
| `/api/webhooks/stripe/connect` | Connected-account webhook |
| `/admin/payouts` | Admin withdrawal review interface |
| `publisher-payout-actions.ts` | Publisher withdrawal and payout-related server actions |
| `src/lib/stripe.ts` | Stripe client and webhook secret helpers |
| `PAYMENTS_AND_PAYOUTS.md` | Payment and payout developer documentation |

Admin review uses a Next.js Server Action. There is no separate REST API route for admin approval.

## 4. Stripe API operations

The implementation uses or should account for these Stripe operations:

- `stripe.transfers.create()` – Transfers funds from the platform to a connected account.
- `stripe.payouts.create()` – Initiates a bank payout from a connected account.
- Connected-account operations must use the correct connected account context, such as `{ stripeAccount: connectedAccountId }`, where required.
- Check connected-account balance and external bank account availability before initiating payouts.
- Use idempotency and existing Stripe IDs to prevent duplicate transfers and payouts.

## 5. Webhook endpoints and event responsibilities

### A. Main platform webhook

**Endpoint:** `/api/webhooks/stripe`

**Environment variable:** `STRIPE_WEBHOOK_SECRET`

Responsibilities:
- Advertiser payment verification.
- Checkout and PaymentIntent events.
- Refunds and disputes.
- Platform transfer events.
- Transfer reversal handling.

Important events:
- `checkout.session.completed`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `charge.refunded`
- `charge.dispute.created`
- `transfer.created`
- `transfer.reversed`

`transfer.created` should be handled by the platform webhook for transfer association and lifecycle logging. It must not mark a withdrawal as completed.

### B. Connected-account webhook

**Endpoint:** `/api/webhooks/stripe/connect`

**Environment variable:** `STRIPE_CONNECT_WEBHOOK_SECRET`

Responsibilities:
- Connected-account updates.
- External bank account changes.
- Bank payout lifecycle.
- Publisher payout status updates.

Important events:
- `account.updated`
- External account events.
- `payout.created`
- `payout.updated`
- `payout.paid`
- `payout.failed`
- `payout.canceled`

The `payout.paid` event is the confirmation used to mark a withdrawal as `COMPLETED`.

The `payout.failed` and `payout.canceled` events must update the withdrawal safely and retain failure details.

### C. Stripe V2 thin-event handling

**Environment variable:** `STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET`

The Connect webhook route supports V2 thin-event notifications using `stripe.parseEventNotification()`.

For ordinary snapshot events, it uses `stripe.webhooks.constructEvent()` and `STRIPE_CONNECT_WEBHOOK_SECRET`.

Preserve this distinction and do not use the V2 secret for ordinary snapshot event signature verification.

## 6. Environment variables

The application uses these Stripe environment variable names:

- `STRIPE_SECRET_KEY` – Platform Stripe secret API key.
- `STRIPE_WEBHOOK_SECRET` – Main platform webhook signing secret.
- `STRIPE_CONNECT_WEBHOOK_SECRET` – Connected-account webhook signing secret.
- `STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET` – V2 thin-event notification signing secret, where applicable.

**Security requirements:**
- Never expose secret values in frontend code, logs, documentation or responses.
- Never ask the user to paste secret values into chat.
- Preserve the existing configured secrets and webhook URLs.
- Do not replace working Workbench webhook secrets with Stripe CLI listener secrets.

## 7. Stripe Connect account configuration

Current test configuration:

- Connected account type/configuration: Recipient.
- Country: US.
- Transfers capability: Active.
- Payouts capability: Active.
- Payments capability: Active.
- Test bank account linked, ending in 6789.
- Default currency: USD.
- Payout schedule: Manual – 2 day rolling basis.
- Test account has previously shown instant-payout eligibility.

Stripe dashboard destinations:

1. Linledge Publisher Payout Webhook → `/api/webhooks/stripe`
2. Linledge Connected Account Webhook → `/api/webhooks/stripe/connect`

Both are configured in Stripe Test/Sandbox mode. Their existing signing secrets must be preserved.

## 8. Withdrawal statuses

Existing statuses are being reused:

| Status | Meaning |
|---|---|
| `PENDING` | Publisher requested withdrawal; awaiting admin review |
| `PROCESSING` | Admin approved; transfer/payout lifecycle in progress |
| `COMPLETED` | Bank payout confirmed through `payout.paid` |
| `REJECTED` | Admin rejected the request |

Existing failure, cancellation and hold statuses should be preserved where applicable. Display the reason and relevant Stripe IDs.

## 9. Completed implementation checklist

- [x] Stripe Connect integration.
- [x] Advertiser payments collected by the platform.
- [x] Publisher withdrawal request and wallet fund reservation.
- [x] Admin payout review page at `/admin/payouts`.
- [x] Admin approval and rejection.
- [x] Stripe Transfer creation after approval.
- [x] Connected-account bank payout handling when sufficient available balance exists.
- [x] Main platform and Connect webhook routes.
- [x] Transfer and payout lifecycle event handling.
- [x] Idempotency and duplicate/stale-event protection.
- [x] Transactional wallet balance updates.
- [x] Payout failure, cancellation and reversal handling.
- [x] Publisher wallet and admin status details.
- [x] `PAYMENTS_AND_PAYOUTS.md` documentation.
- [x] Production build and whole-app TypeScript checks passed.
- [x] Changed-file lint and diff checks passed.
- [x] All 8 existing unit tests passed.

Full-repository lint still reports four errors in unrelated existing files.

## 10. Pending work

- [ ] Verify what triggers a payout after transferred funds become available following settlement.
- [ ] Implement a reliable delayed-payout mechanism if missing.
- [ ] Ensure retries never create duplicate transfers or payouts.
- [ ] Investigate Stripe Instant Payout API support and eligibility.
- [ ] Consider offering Standard and Instant withdrawal options to publishers.
- [ ] Evaluate instant payout fees and communicate them transparently.
- [ ] Test `payout.paid`, `payout.failed` and `payout.canceled` in Stripe Test mode.
- [ ] Verify wallet balances and withdrawal statuses across all scenarios.
- [ ] Verify that the admin and publisher interfaces display consistent lifecycle information.

## 11. Important instructions for the next AI / Copilot

Before changing anything:

1. Inspect the existing implementation and read `PAYMENTS_AND_PAYOUTS.md`.
2. Trace the complete flow from publisher withdrawal request to bank payout.
3. Identify which Stripe API operations and webhook handlers are already implemented.
4. Do not assume that transfer success means bank payout success.
5. Do not create another transfer when retrying a bank payout.
6. Do not change existing webhook URLs, signing secrets or Stripe Dashboard configuration without explicit approval.
7. Do not initiate additional Stripe transfers or payouts during an audit.
8. Preserve existing database statuses and wallet transaction safety unless a justified schema change is required.
9. Explain findings and proposed changes before making major architectural changes.
10. Run build, TypeScript, lint and relevant tests after implementation.

**Primary objective:** Make LinkLedger's publisher withdrawal system reliable, with Standard and potentially Instant bank payouts, accurate wallet accounting, safe retries, and webhook-confirmed payment completion.