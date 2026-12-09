"use client";

import { useActionState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import {
  requestPublisherWithdrawalAction,
  type PublisherPayoutActionState,
} from "@/lib/publisher-payout-actions";

export function PublisherWithdrawalForm({
  walletId,
  currency,
  availableBalance,
  minimumAmount,
  amountStep,
  idempotencyKey,
}: {
  walletId: string;
  currency: string;
  availableBalance: string;
  minimumAmount: string;
  amountStep: string;
  idempotencyKey: string;
}) {
  const [state, action, pending] = useActionState<PublisherPayoutActionState | undefined, FormData>(
    requestPublisherWithdrawalAction,
    undefined,
  );
  const balanceValue = Number(availableBalance);
  const minimumValue = Number(minimumAmount);
  const meetsMinimum = balanceValue >= minimumValue;

  return (
    <div className="mt-5 border-t border-[#e7ece9] pt-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="text-[13px] font-semibold text-[#29463a]">Withdraw funds</h3>
          <p className="mt-1 text-[10px] leading-5 text-[#849088]">
            Standard bank payout. Stripe timing varies by country and bank.
          </p>
        </div>
        {meetsMinimum && (
          <form action={action} className="flex flex-wrap items-end gap-2.5">
            <input type="hidden" name="walletId" value={walletId} />
            <input type="hidden" name="currency" value={currency} />
            <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
            <label className="flex flex-col gap-1 text-[9px] font-semibold text-[#65736c]">
              Amount ({currency})
              <input
                name="amount"
                type="number"
                inputMode="decimal"
                min={minimumAmount}
                max={availableBalance}
                step={amountStep}
                required
                className="h-10 w-36 border border-[#d5ded8] bg-white px-2.5 text-[12px] tabular-nums text-[#243c32] focus:border-[#0e7a5a] focus:outline-none focus:ring-2 focus:ring-[#0e7a5a]/10"
                aria-describedby="withdrawal-limits"
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-10 items-center gap-2 rounded-[4px] bg-[#0e7a5a] px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0a6149] disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? <LoaderCircle size={14} className="animate-spin" /> : <ArrowRight size={14} />}
              {pending ? "Submitting…" : "Withdraw funds"}
            </button>
          </form>
        )}
      </div>

      <p id="withdrawal-limits" className="mt-2 text-[10px] text-[#87928b]">
        Minimum {minimumAmount} {currency} · Maximum {availableBalance} {currency}
      </p>
      {!meetsMinimum && (
        <p className="mt-2 text-[10px] text-[#89651d]">
          Available balance has not reached the minimum withdrawal amount.
        </p>
      )}
      {state?.message && (
        <p
          role={state.success ? "status" : "alert"}
          className={`mt-3 border-l-2 px-3 py-2 text-[10px] leading-5 ${state.success ? "border-[#4d8977] bg-[#edf6f0] text-[#315d50]" : "border-[#c35645] bg-[#fff3f0] text-[#a34a3d]"}`}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}