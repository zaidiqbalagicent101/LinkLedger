
"use client";

import { useActionState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import {
  refreshStripeAccountStatusAction,
  startStripeOnboardingAction,
  type StripeConnectActionState,
} from "@/lib/stripe-connect-actions";

type StripeConnectAccount = {
  country: string | null;
  defaultCurrency: string | null;
  onboardingCompleted: boolean;
  detailsSubmitted: boolean;
  payoutsEnabled: boolean;
  stripeTransfersEnabled: boolean;
  manualPayoutsEnabled: boolean;
};

function statusTone(isReady: boolean) {
  return isReady
    ? "border-[#cce9dc] bg-[#eaf6f0] text-[#0a6149]"
    : "border-[#f0dfb9] bg-[#fff8e9] text-[#936313]";
}

function DetailItem({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-medium text-[#82918b]">
        {label}
      </dt>

      <dd
        className={`mt-1.5 text-[13px] font-semibold leading-5 ${
          positive ? "text-[#0a6149]" : "text-[#263b32]"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

export function StripeConnectPanel({
  account,
  currencies,
  configurationReady,
  configurationMessage,
}: {
  account: StripeConnectAccount | null;
  currencies: string[];
  configurationReady: boolean;
  configurationMessage: string;
}) {
  const initialState: StripeConnectActionState = {};

  const [state, action, pending] = useActionState(
    startStripeOnboardingAction,
    initialState,
  );

  const eligible = Boolean(
    account?.onboardingCompleted &&
      account.payoutsEnabled &&
      account.stripeTransfersEnabled &&
      account.manualPayoutsEnabled,
  );

  return (
    <section
      aria-labelledby="stripe-connect-title"
      className="overflow-hidden rounded-xl border border-[#e0e7e3] bg-white shadow-[0_1px_3px_rgba(18,33,28,0.035)]"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#edf0ee] px-5 py-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#dcebe2] bg-[#f0f8f3] text-[#0e7a5a]">
            <ShieldCheck size={19} strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#0e7a5a]">
              Payout account
            </div>

            <h2
              id="stripe-connect-title"
              className="mt-1 text-[18px] font-bold tracking-tight text-[#12211c]"
            >
              Stripe Connect
            </h2>

            <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-[#6b7c75]">
              Manage your payout account and verification status securely
              through Stripe.
            </p>
          </div>
        </div>

        {account && (
          <span
            className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-semibold ${statusTone(
              eligible,
            )}`}
          >
            {eligible ? (
              <CheckCircle2 size={14} />
            ) : (
              <CircleAlert size={14} />
            )}

            {eligible ? "Payouts enabled" : "Setup required"}
          </span>
        )}
      </div>

      {/* Existing connected account */}
      {account ? (
        <div className="px-5 py-5">
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
            <DetailItem
              label="Verification"
              value={
                account.detailsSubmitted
                  ? "Submitted to Stripe"
                  : "Information required"
              }
              positive={account.detailsSubmitted}
            />

            <DetailItem
              label="Transfers"
              value={
                account.stripeTransfersEnabled
                  ? "Enabled"
                  : "Pending verification"
              }
              positive={account.stripeTransfersEnabled}
            />

            <DetailItem
              label="Bank payouts"
              value={
                account.payoutsEnabled ? "Enabled" : "Not enabled"
              }
              positive={account.payoutsEnabled}
            />

            <DetailItem
              label="Payout schedule"
              value={
                account.manualPayoutsEnabled
                  ? "Manual requests"
                  : "Not configured"
              }
              positive={account.manualPayoutsEnabled}
            />

            <DetailItem
              label="Payout currency"
              value={account.defaultCurrency ?? "—"}
            />
          </div>

          {/* Account actions */}
          {!eligible && (
            <div className="mt-6 flex flex-col gap-3 border-t border-[#edf0ee] pt-5 sm:flex-row sm:items-center">
              <form action={action}>
                <input
                  type="hidden"
                  name="currency"
                  value={account.defaultCurrency ?? ""}
                />

                <button
                  type="submit"
                  disabled={pending || !configurationReady}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0e7a5a] px-4 text-[13px] font-semibold text-white transition hover:bg-[#0a6149] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {pending ? (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  ) : (
                    <ArrowRight size={15} />
                  )}

                  {pending
                    ? "Opening Stripe..."
                    : "Continue Stripe verification"}
                </button>
              </form>

              <form action={refreshStripeAccountStatusAction}>
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#dfe7e2] bg-white px-4 text-[13px] font-semibold text-[#52645c] transition hover:border-[#bfd9cc] hover:bg-[#f6faf7] hover:text-[#0e7a5a] sm:w-auto"
                >
                  <RefreshCw size={14} />
                  Refresh status
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        /* New connected account */
        <div className="px-5 py-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-lg">
              <h3 className="text-[15px] font-semibold text-[#12211c]">
                Connect your Stripe account
              </h3>

              <p className="mt-1.5 text-[13px] leading-5 text-[#6b7c75]">
                Choose the currency for your connected account. Stripe
                will guide you through the account verification process.
              </p>
            </div>

            {configurationReady && currencies.length > 0 ? (
              <form
                action={action}
                className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end"
              >
                <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[#52645c]">
                  Wallet currency

                  <select
                    name="currency"
                    required
                    defaultValue={currencies[0]}
                    className="h-[42px] min-w-[140px] rounded-lg border border-[#dfe7e2] bg-white px-3 text-[13px] font-medium text-[#243c32] outline-none transition focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                  >
                    {currencies.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0e7a5a] px-4 text-[13px] font-semibold text-white transition hover:bg-[#0a6149] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pending ? (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  ) : (
                    <ArrowRight size={15} />
                  )}

                  {pending ? "Opening Stripe..." : "Connect Stripe"}
                </button>
              </form>
            ) : (
              <p className="text-[12px] font-medium leading-5 text-[#936313]">
                {configurationReady
                  ? "A wallet balance is required before connecting Stripe."
                  : configurationMessage ||
                    "Stripe Connect is not configured for this platform."}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Configuration warning */}
      {!configurationReady && configurationMessage && (
        <div className="mx-5 mb-5 rounded-lg border border-[#f0dfb9] bg-[#fff9ed] px-4 py-3">
          <div className="flex items-start gap-2.5">
            <CircleAlert
              size={16}
              className="mt-0.5 shrink-0 text-[#936313]"
            />

            <p className="text-[12px] leading-5 text-[#89651d]">
              {configurationMessage}
            </p>
          </div>
        </div>
      )}

      {/* Action error */}
      {state.message && (
        <div
          role="alert"
          className="mx-5 mb-5 rounded-lg border border-[#f0d2d2] bg-[#fff3f0] px-4 py-3"
        >
          <div className="flex items-start gap-2.5">
            <CircleAlert
              size={16}
              className="mt-0.5 shrink-0 text-[#a33d3d]"
            />

            <p className="text-[12px] leading-5 text-[#a33d3d]">
              {state.message}
            </p>
          </div>
        </div>
      )}

      {/* Ready information */}
      {account && eligible && (
        <div className="border-t border-[#edf0ee] bg-[#f8fbf9] px-5 py-3.5">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              size={15}
              className="mt-0.5 shrink-0 text-[#0e7a5a]"
            />

            <p className="text-[12px] leading-5 text-[#62766a]">
              Your payout account is ready. Bank payouts are initiated
              only after a withdrawal request. Processing time depends
              on Stripe and your bank.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
