"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminDisputeDecisionForm({
  orderId,
  amountMinor,
  currency,
}: {
  orderId: string;
  amountMinor: number;
  currency: string;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState("GIVE_TIME");
  const [deadline, setDeadline] = useState("2026-03-12");
  const [partialAmount, setPartialAmount] = useState("");
  const [reason, setReason] = useState("The order says dofollow and the live link is nofollow. Small Studio has until 12 March to correct it, or the order is refunded in full.");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  const formatAmount = (minor: number) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(minor / 100);

  async function save() {
    if (!reason.trim()) {
      setMessage("Enter a reason, sent to both sides.");
      return;
    }
    if (decision === "PARTIAL_REFUND" && (!Number.isFinite(Number(partialAmount)) || Number(partialAmount) <= 0)) {
      setMessage("Enter a valid partial refund amount.");
      return;
    }

    setPending(true);
    setMessage("");
    const amountMinorValue = decision === "PARTIAL_REFUND" ? Math.round(Number(partialAmount) * 100) : undefined;
    const response = await fetch("/api/admin/disputes/resolve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderId,
        decision,
        reason: reason.trim(),
        ...(decision === "GIVE_TIME" ? { deadline } : {}),
        ...(amountMinorValue ? { amountMinor: amountMinorValue } : {}),
      }),
    });
    const result = await response.json().catch(() => ({ message: "Decision could not be saved." }));
    setPending(false);
    if (!response.ok || !result.success) {
      setMessage(result.message || "Decision could not be saved.");
      return;
    }
    setMessage(result.message);
    router.refresh();
  }

  const choices = [
    { value: "GIVE_TIME", title: "Give Small Studio more time", description: "They fix the link by a date you set." },
    { value: "PARTIAL_REFUND", title: "Partial refund", description: "Split the payment." },
    { value: "FULL_REFUND", title: "Full refund", description: `${formatAmount(amountMinor)} back to the advertiser.` },
    { value: "RELEASE", title: "Release payment", description: "The work meets the agreement." },
  ];

  return (
    <div>
      <h2 className="text-[16px] font-bold text-[#12211c]">Decision</h2>
      <div className="mt-4 space-y-3">
        {choices.map((choice) => (
          <label key={choice.value} className={`block cursor-pointer rounded-xl border p-4 ${decision === choice.value ? "border-[#18a77d] ring-1 ring-[#18a77d]" : "border-[#dce5df]"}`}>
            <div className="flex items-center gap-3">
              <input type="radio" name="decision" value={choice.value} checked={decision === choice.value} onChange={() => setDecision(choice.value)} className="size-4 accent-[#18805f]" />
              <div>
                <p className="text-[13px] font-bold text-[#34443d]">{choice.title}</p>
                <p className="mt-0.5 text-[12px] text-[#718078]">{choice.description}</p>
              </div>
            </div>
            {choice.value === "PARTIAL_REFUND" && decision === choice.value && (
              <input type="number" min="0.01" step="0.01" value={partialAmount} onChange={(event) => setPartialAmount(event.target.value)} placeholder="Enter an amount" className="mt-3 h-10 w-full rounded-lg border border-[#dce5df] px-3 text-[13px] outline-none focus:border-[#18805f]" />
            )}
          </label>
        ))}
      </div>

      {decision === "GIVE_TIME" && (
        <label className="mt-4 block">
          <span className="mb-2 block text-[12px] font-bold text-[#34443d]">New deadline</span>
          <input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} className="h-11 w-full rounded-lg border border-[#dce5df] px-3 text-[13px] outline-none focus:border-[#18805f]" />
        </label>
      )}

      <label className="mt-4 block">
        <span className="mb-2 block text-[12px] font-bold text-[#34443d]">Reason, sent to both sides</span>
        <textarea value={reason} onChange={(event) => setReason(event.target.value)} className="h-28 w-full resize-none rounded-lg border border-[#dce5df] px-3 py-2 text-[13px] leading-5 text-[#34443d] outline-none focus:border-[#18805f]" />
      </label>

      <button type="button" onClick={save} disabled={pending} className="mt-4 min-h-12 w-full rounded-lg bg-[#18805f] px-4 text-[13px] font-bold text-white hover:bg-[#096a50] disabled:opacity-50">
        {pending ? "Saving…" : "Save decision"}
      </button>
      {message && <p role="status" className="mt-3 text-[12px] font-semibold text-[#6075bd]">{message}</p>}
    </div>
  );
}
