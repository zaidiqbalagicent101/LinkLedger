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
    <div>
      <form action={action} className="flex items-center gap-2.5">
        <input type="hidden" name="payoutRequestId" value={payoutRequestId} />
        <button
          type="submit"
          name="decision"
          value="APPROVE"
          disabled={pending}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#18805f] px-5 text-[13px] font-bold text-white shadow-[0_5px_14px_-8px_rgba(24,128,95,0.8)] hover:bg-[#096a50] disabled:opacity-50"
        >
          {pending ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}
          {retry ? "Retry transfer" : "Approve and send"}
        </button>
        <button
          type="submit"
          name="decision"
          value="REJECT"
          disabled={pending}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#eccdca] bg-white px-5 text-[13px] font-bold text-[#a34a3d] hover:bg-[#fff3f0] disabled:opacity-50"
        >
          <X size={15} />
          Reject
        </button>
      </form>
      {state?.message && (
        <p role={state.success ? "status" : "alert"} className="mt-2 text-[12px] leading-5 text-[#65736c]">
          {state.message}
        </p>
      )}
    </div>
  );
}