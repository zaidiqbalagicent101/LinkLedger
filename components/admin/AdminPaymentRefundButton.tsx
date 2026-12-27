"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminPaymentRefundButton({
  orderId,
  amountMinor,
  currency,
}: {
  orderId: string;
  amountMinor: number;
  currency: string;
}) {
  const router = useRouter();
  const [refundType, setRefundType] = useState<"full" | "partial">("full");
  const [partialAmount, setPartialAmount] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const amount = new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amountMinor / 100);

  async function refund() {
    const parsedPartial = Number(partialAmount);
    if (!reason.trim()) {
      setMessage("Enter a reason for the refund.");
      return;
    }
    if (refundType === "partial" && (!Number.isFinite(parsedPartial) || parsedPartial <= 0)) {
      setMessage("Enter a valid partial refund amount.");
      return;
    }

    const amountMinorValue = refundType === "full" ? amountMinor : Math.round(parsedPartial * 100);
    if (amountMinorValue > amountMinor) {
      setMessage("The refund amount cannot exceed the captured amount.");
      return;
    }

    setPending(true);
    setMessage("");
    const response = await fetch("/api/admin/payments/refund", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId, amountMinor: amountMinorValue, reason: reason.trim() }),
    });
    const result = await response.json().catch(() => ({ message: "Refund could not be started." }));
    setPending(false);
    if (!response.ok || !result.success) {
      setMessage(result.message || "Refund could not be started.");
      return;
    }
    setMessage(result.message || "Refund completed.");
    router.refresh();
  }

  return (
    <div>
      <h2 className="text-[16px] font-bold text-[#12211c]">Refund the advertiser</h2>
      <div className="mt-4 space-y-3">
        <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${refundType === "full" ? "border-[#18a77d] ring-1 ring-[#18a77d]" : "border-[#dce5df]"}`}>
          <input type="radio" name="refundType" checked={refundType === "full"} onChange={() => setRefundType("full")} className="size-4 accent-[#18805f]" />
          <span className="text-[13px] font-bold text-[#34443d]">Full refund</span>
          <span className="ml-auto text-[13px] text-[#718078]">{amount}</span>
        </label>
        <label className={`block rounded-xl border p-4 ${refundType === "partial" ? "border-[#18a77d] ring-1 ring-[#18a77d]" : "border-[#dce5df]"}`}>
          <div className="flex items-center gap-3">
            <input type="radio" name="refundType" checked={refundType === "partial"} onChange={() => setRefundType("partial")} className="size-4 accent-[#18805f]" />
            <span className="text-[13px] font-bold text-[#34443d]">Partial refund</span>
          </div>
          {refundType === "partial" ? (
            <input type="number" min="0.01" step="0.01" value={partialAmount} onChange={(event) => setPartialAmount(event.target.value)} placeholder="Enter an amount" className="mt-3 h-10 w-full rounded-lg border border-[#dce5df] px-3 text-[13px] outline-none focus:border-[#18805f]" />
          ) : <p className="mt-1 pl-7 text-[12px] text-[#718078]">Enter an amount</p>}
        </label>
      </div>

      <label className="mt-4 block">
        <span className="mb-2 block text-[12px] font-bold text-[#34443d]">Reason</span>
        <textarea value={reason} onChange={(event) => setReason(event.target.value)} className="h-24 w-full resize-none rounded-lg border border-[#d54f45] px-3 py-2 text-[13px] outline-none focus:border-[#18805f]" />
        <span className="mt-1 block text-[11px] text-[#718078]">Enter a reason. Both sides will see it.</span>
      </label>

      <button type="button" onClick={refund} disabled={pending} className="mt-4 min-h-12 w-full rounded-lg bg-[#b9362f] px-4 text-[13px] font-bold text-white hover:bg-[#9f2b25] disabled:opacity-50">
        {pending ? "Processing…" : `Refund ${refundType === "full" ? amount : partialAmount ? new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(partialAmount)) : "amount"}`}
      </button>
      <p className="mt-3 text-[12px] leading-5 text-[#718078]">
        {refundType === "full" ? "A full refund cancels the order. This cannot be undone." : "A partial refund will refund only the entered amount."}
      </p>
      {message && <p role="status" className="mt-3 text-[12px] font-semibold text-[#a34a3d]">{message}</p>}
    </div>
  );
}
