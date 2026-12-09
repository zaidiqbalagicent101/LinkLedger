"use client";

import { useActionState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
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
    ? "border-[#cfe3d6] bg-[#f0f8f3] text-[#35684d]"
    : "border-[#eadfc7] bg-[#fff9ed] text-[#89651d]";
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
  const [state, action, pending] = useActionState(startStripeOnboardingAction, initialState);
  const eligible = Boolean(
    account?.onboardingCompleted &&
      account.payoutsEnabled &&
      account.stripeTransfersEnabled &&
      account.manualPayoutsEnabled,
  );

  return (
    <section
      aria-labelledby="stripe-connect-title"
      className="rounded-[4px] border border-[#dfe5e1] bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase text-[#39705e]">
            <ShieldCheck size={14} />
            Payout account
          </div>
          <h2 id="stripe-connect-title" className="mt-1 text-[16px] font-semibold text-[#29463a]">
            Stripe Connect
          </h2>
          <p className="mt-1 max-w-[560px] text-[11px] leading-5 text-[#748179]">
            Verify your payout account securely with Stripe. LinkLedger never receives your bank details.
          </p>
        </div>
        {account && (
          <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[10px] font-semibold ${statusTone(eligible)}`}>
            {eligible ? <CheckCircle2 size={13} /> : <CircleAlert size={13} />}
            {eligible ? "Payouts enabled" : "Setup required"}
          </span>
        )}
      </div>

      {account ? (
        <>
          <dl className="mt-4 grid gap-3 border-y border-[#e7ece9] py-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <dt className="text-[9px] font-medium text-[#87928b]">Verification</dt>
              <dd className="mt-1 text-[11px] font-semibold text-[#3d5147]">
                {account.detailsSubmitted ? "Submitted to Stripe" : "Information required"}
              </dd>
            </div>
            <div>
              <dt className="text-[9px] font-medium text-[#87928b]">Transfers</dt>
              <dd className="mt-1 text-[11px] font-semibold text-[#3d5147]">
                {account.stripeTransfersEnabled ? "Enabled" : "Pending verification"}
              </dd>
            </div>
            <div>
              <dt className="text-[9px] font-medium text-[#87928b]">Bank payouts</dt>
              <dd className="mt-1 text-[11px] font-semibold text-[#3d5147]">
                {account.payoutsEnabled ? "Enabled" : "Not enabled"}
              </dd>
            </div>
            <div>
              <dt className="text-[9px] font-medium text-[#87928b]">Payout schedule</dt>
              <dd className="mt-1 text-[11px] font-semibold text-[#3d5147]">
                {account.manualPayoutsEnabled ? "Manual requests" : "Not configured"}
              </dd>
            </div>
            <div>
              <dt className="text-[9px] font-medium text-[#87928b]">Payout currency</dt>
              <dd className="mt-1 text-[11px] font-semibold text-[#3d5147]">
                {account.defaultCurrency ?? "—"}
              </dd>
            </div>
          </dl>

          {!eligible && (
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <form action={action}>
                <input type="hidden" name="currency" value={account.defaultCurrency ?? ""} />
                <button
                  type="submit"
                  disabled={pending || !configurationReady}
                  className="inline-flex min-h-10 items-center gap-2 rounded-[4px] bg-[#0e7a5a] px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0a6149] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pending ? <LoaderCircle size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                  {pending ? "Opening Stripe…" : "Continue Stripe verification"}
                </button>
              </form>
              <form action={refreshStripeAccountStatusAction}>
                <button
                  type="submit"
                  className="inline-flex min-h-10 items-center gap-2 border border-[#d8e2dc] bg-white px-3 text-[11px] font-semibold text-[#536b5d] hover:border-[#9bb9a7]"
                >
                  <RefreshCw size={13} />
                  Refresh status
                </button>
              </form>
            </div>
          )}
        </>
      ) : (
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-[#e7ece9] pt-4">
          <p className="max-w-[510px] text-[11px] leading-5 text-[#748179]">
            Select the currency you want Stripe to use for this connected account. Only currencies supported for your country can be selected.
          </p>
          {configurationReady && currencies.length ? (
            <form action={action} className="flex flex-wrap items-end gap-2.5">
              <label className="flex flex-col gap-1 text-[9px] font-semibold text-[#65736c]">
                Wallet currency
                <select
                  name="currency"
                  required
                  defaultValue={currencies[0]}
                  className="h-10 min-w-24 border border-[#d5ded8] bg-white px-2 text-[11px] text-[#243c32]"
                >
                  {currencies.map((currency) => <option key={currency}>{currency}</option>)}
                </select>
              </label>
              <button
                type="submit"
                disabled={pending}
                className="inline-flex min-h-10 items-center gap-2 rounded-[4px] bg-[#0e7a5a] px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0a6149] disabled:opacity-50"
              >
                {pending ? <LoaderCircle size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                {pending ? "Opening Stripe…" : "Connect Stripe"}
              </button>
            </form>
          ) : (
            <p className="text-[10px] font-medium text-[#89651d]">
              {configurationReady ? "A wallet balance is required before connecting Stripe." : configurationMessage || "Stripe Connect is not configured for this platform."}
            </p>
          )}
        </div>
      )}

      {!configurationReady && configurationMessage && (
        <p className="mt-3 border-l-2 border-[#d1a655] bg-[#fff9ed] px-3 py-2 text-[10px] leading-5 text-[#89651d]">
          {configurationMessage}
        </p>
      )}

      {state.message && (
        <p role="alert" className="mt-3 border-l-2 border-[#c35645] bg-[#fff3f0] px-3 py-2 text-[11px] leading-5 text-[#a34a3d]">
          {state.message}
        </p>
      )}

      {account && eligible && (
        <p className="mt-3 text-[10px] leading-5 text-[#849088]">
          Bank payouts are sent only after a withdrawal request; processing time depends on Stripe and your bank.
        </p>
      )}
    </section>
  );
}