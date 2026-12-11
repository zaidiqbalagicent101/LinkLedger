"use client";

import { useActionState } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import {
  reviewPublisherPayoutAction,
  type PublisherPayoutActionState,
} from "@/lib/publisher-payout-actions";

export function AdminPayoutReviewForm({
  payoutRequestId,
  retry = false,
}: {
  payoutRequestId: string;
  retry?: boolean;
}) {
  const [state, action, pending] = useActionState<PublisherPayoutActionState | undefined, FormData>(
    reviewPublisherPayoutAction,
    undefined,
  );

  return (
    <div className="min-w-[210px]">
      <form action={action} className="flex items-center gap-2">
        <input type="hidden" name="payoutRequestId" value={payoutRequestId} />
        <button
          type="submit"
          name="decision"
          value="APPROVE"
          disabled={pending}
          className="inline-flex min-h-9 items-center gap-1.5 bg-[#0e7a5a] px-2.5 text-[10px] font-semibold text-white hover:bg-[#0a6149] disabled:opacity-50"
        >
          {pending ? <LoaderCircle size={12} className="animate-spin" /> : <Check size={12} />}
          {retry ? "Retry transfer" : "Approve"}
        </button>
        <button
          type="submit"
          name="decision"
          value="REJECT"
          disabled={pending}
          className="inline-flex min-h-9 items-center gap-1.5 border border-[#e1c2bd] px-2.5 text-[10px] font-semibold text-[#a34a3d] hover:bg-[#fff3f0] disabled:opacity-50"
        >
          <X size={12} />
          Reject
        </button>
      </form>
      {state?.message && (
        <p role={state.success ? "status" : "alert"} className="mt-1 text-[10px] leading-4 text-[#65736c]">
          {state.message}
        </p>
      )}
    </div>
  );
}