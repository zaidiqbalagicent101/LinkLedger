"use client";

import { useActionState, useState } from "react";
import { Check, Clock3, LoaderCircle } from "lucide-react";
import { reviewWebsiteAction, type AdminActionState } from "@/lib/admin-actions";

export function AdminReviewForm({
  websiteId,
  ownershipVerified,
}: {
  websiteId: string;
  ownershipVerified: boolean;
}) {
  const [state, action, pending] = useActionState<AdminActionState | undefined, FormData>(
    reviewWebsiteAction,
    undefined,
  );
  const [decision, setDecision] = useState<"APPROVED" | "CHANGES_REQUESTED">("CHANGES_REQUESTED");
  const checklist = [
    ["checklistOriginalContent", "Original content, updated in the last 30 days"],
    ["checklistProhibitedContent", "No gambling, adult or illegal content"],
    ["checklistSponsoredLabels", "Sponsored posts are labelled"],
    ["checklistContactEditor", "Contact page and named editor"],
  ] as const;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="websiteId" value={websiteId} />
      {state?.message && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700" role="alert">{state.message}</p>}

      <section className="rounded-xl border border-[#dfe7e2] bg-white p-4">
        <h2 className="text-[15px] font-semibold">Checklist</h2>
        {!ownershipVerified && <p className="mt-1 text-[11px] text-[#98620d]">Ownership proof is missing. Review the evidence carefully before making your decision.</p>}
        <div className="mt-3 space-y-3">
          {checklist.map(([name, label]) => (
            <label key={name} className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-5 text-[#34443d]">
              <input type="checkbox" name={name} className="mt-0.5 size-4 shrink-0 accent-[#0e8061]" />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[#dfe7e2] bg-white p-4">
        <h2 className="text-[15px] font-semibold">Decision</h2>
        <div className="mt-3 space-y-2">
          <label className={`flex min-h-[62px] cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-3 ${decision === "APPROVED" ? "border-2 border-[#0e8061] bg-[#f2f8f4]" : "border-[#dce5df] bg-white"}`}>
            <input type="radio" name="decision" value="APPROVED" checked={decision === "APPROVED"} onChange={() => setDecision("APPROVED")} className="mt-0.5 size-4 accent-[#0e8061]" />
            <span><span className="block text-[12px] font-semibold">Approve</span><span className="mt-0.5 block text-[10px] text-[#718078]">Services go live right away.</span></span>
          </label>
          <label className={`flex min-h-[62px] cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-3 ${decision === "CHANGES_REQUESTED" ? "border-2 border-[#0e8061] bg-[#f2f8f4]" : "border-[#dce5df] bg-white"}`}>
            <input type="radio" name="decision" value="CHANGES_REQUESTED" checked={decision === "CHANGES_REQUESTED"} onChange={() => setDecision("CHANGES_REQUESTED")} className="mt-0.5 size-4 accent-[#0e8061]" />
            <span><span className="block text-[12px] font-semibold">Ask for changes</span><span className="mt-0.5 block text-[10px] text-[#718078]">Publisher can fix the listing and resubmit.</span></span>
          </label>
        </div>
        {decision === "CHANGES_REQUESTED" && (
          <label className="mt-3 block text-[11px] font-semibold text-[#34443d]">
            What should change?
            <textarea name="rejectionReason" rows={4} maxLength={5000} required className="mt-1.5 w-full rounded-lg border border-[#d5ded8] px-3 py-2 text-[12px] font-normal outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10" placeholder="Explain what needs to be updated." />
            {state?.errors?.rejectionReason && <span className="mt-1 block font-normal text-red-700">{state.errors.rejectionReason}</span>}
          </label>
        )}
        <p className="mt-2 text-[10px] text-[#718078]">{decision === "CHANGES_REQUESTED" ? "The publisher will see this message." : "Use the checklist and ownership evidence to make your final decision."}</p>
        <button type="submit" disabled={pending} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0e8061] px-4 text-[12px] font-semibold text-white hover:bg-[#096a50] disabled:cursor-not-allowed disabled:opacity-70">
          {pending ? <LoaderCircle className="animate-spin" size={15} /> : decision === "APPROVED" ? <Check size={15} /> : <Clock3 size={15} />}
          {pending ? "Saving review..." : "Send and open next"}
        </button>
      </section>
    </form>
  );
}