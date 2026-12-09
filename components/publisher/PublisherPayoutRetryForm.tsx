"use client";

import { useActionState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import {
  retryPublisherPayoutAction,
  type PublisherPayoutActionState,
} from "@/lib/publisher-payout-actions";

export function PublisherPayoutRetryForm({ payoutRequestId }: { payoutRequestId: string }) {
  const [state, action, pending] = useActionState<PublisherPayoutActionState | undefined, FormData>(
    retryPublisherPayoutAction,
    undefined,
  );

  return (
    <div className="mt-2">
      <form action={action}>
        <input type="hidden" name="payoutRequestId" value={payoutRequestId} />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-8 items-center gap-1.5 border border-[#d8e2dc] bg-white px-2 text-[9px] font-semibold text-[#466253] hover:border-[#9bb9a7] disabled:opacity-50"
        >
          {pending ? <LoaderCircle size={11} className="animate-spin" /> : <RefreshCw size={11} />}
          {pending ? "Checking…" : "Retry bank payout"}
        </button>
      </form>
      {state?.message && (
        <p role={state.success ? "status" : "alert"} className="mt-1 max-w-[190px] text-[9px] leading-4 text-[#718078]">
          {state.message}
        </p>
      )}
    </div>
  );
}