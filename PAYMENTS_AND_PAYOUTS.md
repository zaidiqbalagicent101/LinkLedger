# Payments and Payouts

This guide maps the advertiser payment integrations and publisher payout integration. They are separate money flows: an advertiser payment funds an order and publisher wallet earning; a publisher payout withdraws available wallet funds to the publisher's Stripe connected account and bank.

## 1. Advertiser Payments

Supported providers are Stripe Checkout and Razorpay Checkout. The advertiser chooses the provider on a marketplace service's **Buy Now** action.

### Flow

```mermaid
flowchart TD
  A[Buy Now] --> B[POST /api/payments/create]
  B --> C[buyPublisherServiceAction]
  C --> D[Create or reuse order and payment attempt]
  D --> E{Provider}
  E -->|Stripe| F[Create Stripe Checkout Session]
  E -->|Razorpay| G[Create Razorpay order]
  F --> H[Customer pays in Stripe Checkout]
  G --> I[Customer pays in Razorpay Checkout]
  H --> J[Stripe webhook]
  I --> K[Razorpay webhook]
  J --> L[Mark order PAID and record wallet earning]
  K --> L
  I --> M[POST /api/payments/verify]
  M --> N[Verify signature; webhook remains authoritative]
```

### Files

| File | Responsibility |
| --- | --- |
| [app/advertiser/marketplace/page.tsx](app/advertiser/marketplace/page.tsx), [app/advertiser/marketplace/[websiteId]/page.tsx](app/advertiser/marketplace/[websiteId]/page.tsx), [app/advertiser/cart/page.tsx](app/advertiser/cart/page.tsx) | Marketplace and cart pages that render the purchase control. |
| [components/advertiser/BuyNowButton.tsx](components/advertiser/BuyNowButton.tsx) | Provider selection, creates checkout request, opens Razorpay or redirects to Stripe, polls for order status. |
| [app/api/payments/create/route.ts](app/api/payments/create/route.ts) | Authenticates advertiser, rate-limits, validates request shape, calls purchase action. |
| [app/api/payments/verify/route.ts](app/api/payments/verify/route.ts) | Razorpay client-return verification endpoint; payment confirmation is finalized by webhook. |
| [app/api/payments/status/route.ts](app/api/payments/status/route.ts) | Returns order payment state; POST can retrieve and confirm a completed Stripe Checkout Session after redirect. |
| [lib/purchase-actions.ts](lib/purchase-actions.ts) | Owns idempotent order/payment-attempt creation and provider-specific checkout creation. |
| [lib/stripe.ts](lib/stripe.ts) | Stripe client, checkout base URL validation, and Stripe webhook secrets. |
| [lib/razorpay.ts](lib/razorpay.ts) | Razorpay client/config, minor-unit conversion, signature verification, payment-event logging. |
| [app/api/webhooks/stripe/route.ts](app/api/webhooks/stripe/route.ts) | Handles Stripe Checkout completion, PaymentIntent success/failure, refunds, and payout transfer lifecycle events. |
| [app/api/webhooks/razorpay/route.ts](app/api/webhooks/razorpay/route.ts) | Handles captured/failed/authorized payments and refunds. Validates webhook signature and deduplicates events. |
| [lib/publisher-wallet.ts](lib/publisher-wallet.ts) | Records captured earnings, releases completed-order earnings, and applies refund deductions. |
| [components/orders/StripePaymentReturnNotice.tsx](components/orders/StripePaymentReturnNotice.tsx) | Confirms payment status after returning from Stripe Checkout. |
| [app/admin/payments/page.tsx](app/admin/payments/page.tsx) | Read-only admin view of provider, order status, gateway IDs, and payment dates. |

### Payment data and status

- `Order.paymentStatus` is the order-level state. It is not the same as the publishing/fulfillment `Order.status`.
- `PaymentAttempt` stores provider, amount/currency, idempotency key, gateway IDs, and attempt state.
- The webhook handlers are the normal source of truth for asynchronous gateway events. Do not mark an order paid based only on a browser callback.
- On capture, `recordCapturedPublisherEarning` creates an idempotent `ORDER_EARNING`. It is pending until order fulfillment completes; completion releases the net earning to the publisher's available wallet balance.
- Refund events update the order/payment attempt and add wallet refund deductions.

## 2. Publisher Payouts

Publisher payouts use Stripe Connect. They are not advertiser payments and are not confirmed by the payment webhooks above. A withdrawal has two Stripe stages: a platform-to-connected-account transfer, then a connected-account bank payout.

### Flow

```mermaid
flowchart TD
  A[Publisher wallet] --> B[Connect Stripe / verify account]
  B --> C[Check profile country and payout capabilities]
  C --> D[Request withdrawal]
  D --> E[Reserve available wallet funds; PENDING]
  E --> F{Admin review at /admin/payouts}
  F -->|Reject| G[Release reservation; REJECTED]
  F -->|Approve| H[Create platform Stripe Transfer]
  H --> I[Connected account balance settles]
  I --> J[Create connected-account Stripe Payout]
  J --> K{Connected payout event}
  K -->|payout.paid| L[Mark completed; update wallet totals]
  K -->|payout.failed or canceled| M[Mark failed; allow deliberate retry]
  K -->|created or updated| N[Keep processing]
```

### Files

| File | Responsibility |
| --- | --- |
| [app/admin/payouts/page.tsx](app/admin/payouts/page.tsx) | Admin review queue showing publisher, amount, current state, transfer/payout IDs, failure detail, and review controls. |
| [components/admin/AdminPayoutReviewForm.tsx](components/admin/AdminPayoutReviewForm.tsx) | Submits admin approval/rejection decisions and safe retries when approval did not create a transfer. |
| [app/publisher/wallet/page.tsx](app/publisher/wallet/page.tsx) | Loads balances and transaction history, checks profile-country eligibility, renders Connect setup and withdrawal controls. |
| [components/publisher/StripeConnectPanel.tsx](components/publisher/StripeConnectPanel.tsx) | Starts onboarding, displays verification/capability status, and requests a status refresh. |
| [app/api/publisher/stripe/connect/refresh/route.ts](app/api/publisher/stripe/connect/refresh/route.ts) | Validates the publisher's account/currency and creates a new onboarding link when Stripe requires refreshed verification. |
| [lib/stripe-connect-actions.ts](lib/stripe-connect-actions.ts) | Validates country and currency, creates/reuses the Stripe connected account, starts onboarding, refreshes account status. |
| [lib/stripe-connect.ts](lib/stripe-connect.ts) | Connect country/currency rules, Stripe onboarding links, account synchronization, and exact minor-unit conversion. |
| [components/publisher/PublisherWithdrawalForm.tsx](components/publisher/PublisherWithdrawalForm.tsx) | Collects a withdrawal amount and submits the server action with wallet/currency/idempotency data. |
| [lib/publisher-payout-actions.ts](lib/publisher-payout-actions.ts) | Reserves wallet funds, creates platform transfer and connected bank payout, handles uncertain/failing API calls, and retries eligible requests. |
| [components/publisher/PublisherPayoutRetryForm.tsx](components/publisher/PublisherPayoutRetryForm.tsx) | Invokes the publisher's retry action for an eligible withdrawal. |
| [app/api/webhooks/stripe/connect/route.ts](app/api/webhooks/stripe/connect/route.ts) | Handles connected-account updates and `payout.*` events; marks bank payouts completed or failed. |
| [app/api/webhooks/stripe/route.ts](app/api/webhooks/stripe/route.ts) | Handles platform `transfer.created` and `transfer.reversed` events for payout requests. |
| [lib/publisher-wallet.ts](lib/publisher-wallet.ts) | Shared wallet ledger and balance transitions for earnings/refunds. |
| [lib/order-fulfillment-actions.ts](lib/order-fulfillment-actions.ts) | Calls `releaseCompletedPublisherEarnings` when an order is completed, making eligible earnings withdrawable. |

### Payout lifecycle and important distinctions

- A wallet `PAYOUT_REQUEST` reserves funds: available balance decreases and on-hold balance increases.
- A publisher request begins as `PENDING` and awaits review in `/admin/payouts`. Rejection releases the reserved amount; approval moves the request to `PROCESSING` and begins Stripe transfer creation.
- A Stripe `transfer` moves funds from the platform to the connected Stripe account. It does **not** mean the bank payout is complete.
- A connected-account Stripe `payout` is the bank payout. `payout.paid` is what completes the wallet withdrawal and increments `totalWithdrawn`.
- A payout can remain `PROCESSING` while funds settle or Stripe processes the bank payout. A Stripe Payments row marked “Succeeded” is not proof that this bank payout completed; check Stripe's Payouts view and the `po_...` payout ID.
- Connected-account payout events must be delivered to `/api/webhooks/stripe/connect`. Platform transfer events go to `/api/webhooks/stripe`.
- Payouts use Stripe's manual payout schedule. After the transfer settles, the application creates a connected-account payout when the requested amount is available. If the connected balance is insufficient, it remains processing; a publisher or admin must use the guarded retry control after funds settle. No automatic retry is run, to avoid duplicate bank movements.
- The configured platform country is compared to the publisher profile country. The connected account is created in that platform country; use accurate publisher identity details.

## 3. Shared Data Model and Configuration

### Database

The source schema is [prisma/schema.prisma](prisma/schema.prisma). Key models:

- `Order`: order fulfillment state plus order-level payment status and gateway references.
- `PaymentAttempt`: one record per provider payment attempt.
- `PublisherWallet`: per-publisher, per-currency balances and totals.
- `WalletTransaction`: append-oriented earning, refund, and payout ledger records.
- `PayoutRequest`: withdrawal state, attempt count, Stripe transfer ID, and Stripe payout ID.
- `StripeAccount`: publisher-to-connected-account link and cached capability/onboarding state.
- `StripeWebhookEvent` and `RazorpayWebhookEvent`: webhook event idempotency records.

### Environment variable names

Set these in the runtime environment; never put credential values in this guide or source control.

| Variable | Used by |
| --- | --- |
| `STRIPE_SECRET_KEY` | Stripe API client for Checkout, Connect, transfers, and payouts. |
| `STRIPE_WEBHOOK_SECRET` | Platform Stripe webhook at `/api/webhooks/stripe`. |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | Connected-account Stripe webhook at `/api/webhooks/stripe/connect`. |
| `STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET` | Stripe Connect account/v2 event notification verification at `/api/webhooks/stripe/connect`. |
| `STRIPE_CONNECT_PLATFORM_COUNTRY` | ISO alpha-2 platform country and publisher eligibility constraint. |
| `PUBLISHER_MINIMUM_WITHDRAWAL_AMOUNT` | Minimum publisher withdrawal amount. |
| `APP_BASE_URL` / `NEXT_PUBLIC_APP_URL` | Stripe Checkout and onboarding return/refresh URLs. |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay API and checkout configuration. |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature verification. |

## 4. Where to Start When Debugging

- Checkout did not open: inspect `BuyNowButton`, `/api/payments/create`, then `buyPublisherServiceAction`; check server logs for `linkledger-payments` events.
- Gateway says paid but order is pending: inspect the matching provider webhook delivery, signature configuration, `PaymentAttempt` gateway IDs, and the handler's amount/currency checks.
- Order is paid but publisher has no available balance: inspect the `ORDER_EARNING` ledger row and the order completion path in `order-fulfillment-actions.ts`.
- Withdrawal is processing: inspect the `PayoutRequest` status and both Stripe IDs. No `stripeTransferId` usually means the platform transfer is not confirmed; a transfer ID without `stripePayoutId` means the bank payout may still be waiting for connected-account balance settlement. If a `stripePayoutId` exists, check the Connect webhook delivery and its event processing logs.
- Connect onboarding is blocked: inspect the saved `PublisherProfile.country`, platform country configuration, connected-account country/currency, and the account capability status refreshed by `syncStripeConnectedAccount`.

Before changing payment or payout state transitions, preserve idempotency and validate provider object IDs, amount, currency, account scope, and webhook signatures.