"use client";

import { useActionState, useState } from "react";
import { Check, LoaderCircle, MessageSquareText, X } from "lucide-react";
import {
  cancelCollaborationRequestAction,
  respondToCollaborationRequestAction,
  respondToRevisedProposalAction,
  type CollaborationActionState,
} from "@/lib/collaboration-actions";

export function PublisherRequestResponseForm({
  children,
  requestId,
  currency,
  listedPrice,
  offeredPrice,
  offeredCurrency,
  requestedDeliveryDays,
  advertiserName,
  advertiserCountry,
  advertiserSinceYear,
  ordersCompleted,
  ordersWithYou,
  ordersCancelled,
}: {
  children: React.ReactNode;
  requestId: string;
  currency: string;
  listedPrice: number;
  offeredPrice: number;
  offeredCurrency: string;
  requestedDeliveryDays: number;
  advertiserName: string;
  advertiserCountry: string;
  advertiserSinceYear: number;
  ordersCompleted: number;
  ordersWithYou: number;
  ordersCancelled: number;
}) {
  const [state, action, pending] = useActionState<CollaborationActionState | undefined, FormData>(
    respondToCollaborationRequestAction,
    undefined,
  );
  const [decision, setDecision] = useState<"ACCEPTED" | "NEGOTIATION" | "REJECTED">("NEGOTIATION");
  const [counterPrice, setCounterPrice] = useState(((listedPrice + offeredPrice) / 2).toFixed(2));
  const [deliveryDays, setDeliveryDays] = useState(String(requestedDeliveryDays));
  const formatPrice = (amount: number, currencyCode = currency) => new Intl.NumberFormat("en", { style: "currency", currency: currencyCode }).format(amount);
  const choiceClass = (selected: boolean) => `flex min-h-[72px] cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-3.5 transition-colors ${selected ? "border-2 border-[#0e8b68] bg-[#f2f8f4]" : "border-[#dce5df] bg-white hover:bg-[#f8faf8]"}`;
  const fieldClass = "mt-1.5 h-11 w-full rounded-lg border border-[#d5ded8] bg-white px-3 text-[14px] font-normal text-[#17251f] outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-3">
        {children}
        <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
        <h2 className="mb-3 text-[18px] font-semibold">Your reply</h2>
        <form action={action} className="space-y-2.5">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="revisedCurrency" value={currency} />
      <input type="hidden" name="revisedDeliveryDays" value={deliveryDays} />
      {state?.message && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[14px] text-[#b42318]" role="alert">{state.message}</p>}

      <label className={choiceClass(decision === "ACCEPTED")}>
        <input type="radio" name="replyMode" value="ACCEPTED" checked={decision === "ACCEPTED"} onChange={() => setDecision("ACCEPTED")} className="mt-0.5 size-[18px] accent-[#0e8b68]" />
        <span><span className="block text-[14px] font-semibold">Accept {formatPrice(offeredPrice, offeredCurrency)}</span><span className="mt-0.5 block text-[12px] text-[#718078]">The advertiser pays, then you start work.</span></span>
      </label>

      <label className={choiceClass(decision === "NEGOTIATION")}>
        <input type="radio" name="replyMode" value="NEGOTIATION" checked={decision === "NEGOTIATION"} onChange={() => setDecision("NEGOTIATION")} className="mt-0.5 size-[18px] accent-[#0e8b68]" />
        <span><span className="block text-[14px] font-semibold">Send a counter-offer</span><span className="mt-0.5 block text-[12px] text-[#718078]">Suggest a different price or timing.</span></span>
      </label>

      {decision === "NEGOTIATION" && (
        <div className="space-y-3 rounded-xl bg-[#f1f7f3] p-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[12px] font-semibold">Your price
              <input name="revisedPrice" type="number" min="0.01" max="99999999.99" step="0.01" value={counterPrice} onChange={(event) => setCounterPrice(event.target.value)} className={fieldClass} aria-invalid={Boolean(state?.errors?.revisedPrice)} />
              {state?.errors?.revisedPrice && <span className="mt-1 block text-[12px] font-normal text-[#b42318]">{state.errors.revisedPrice}</span>}
            </label>
            <label className="block text-[12px] font-semibold">Delivery (days)
              <input name="deliveryDaysDisplay" type="number" min="1" max="365" step="1" value={deliveryDays} onChange={(event) => setDeliveryDays(event.target.value)} className={fieldClass} aria-invalid={Boolean(state?.errors?.revisedDeliveryDays)} />
              {state?.errors?.revisedDeliveryDays && <span className="mt-1 block text-[12px] font-normal text-[#b42318]">{state.errors.revisedDeliveryDays}</span>}
            </label>
          </div>
          <label className="block text-[12px] font-semibold">Message
            <textarea name="publisherResponse" rows={3} maxLength={5000} className="mt-1.5 w-full rounded-lg border border-[#d5ded8] bg-white px-3 py-2 text-[14px] font-normal outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10" placeholder="Explain your counter-offer" />
            {state?.errors?.publisherResponse && <span className="mt-1 block text-[12px] font-normal text-[#b42318]">{state.errors.publisherResponse}</span>}
          </label>
        </div>
      )}

      <label className={choiceClass(decision === "REJECTED")}>
        <input type="radio" name="replyMode" value="REJECTED" checked={decision === "REJECTED"} onChange={() => setDecision("REJECTED")} className="mt-0.5 size-[18px] accent-[#0e8b68]" />
        <span><span className="block text-[14px] font-semibold">Decline</span><span className="mt-0.5 block text-[12px] text-[#718078]">Tell them why in one line.</span></span>
      </label>

      {decision === "REJECTED" && (
        <label className="block text-[12px] font-semibold">Message (optional)
          <textarea name="publisherResponse" rows={2} maxLength={5000} className="mt-1.5 w-full rounded-lg border border-[#d5ded8] bg-white px-3 py-2 text-[14px] font-normal outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10" />
        </label>
      )}

        <div className="flex flex-wrap gap-2 pt-0.5">
        {decision === "ACCEPTED" ? (
          <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0e8061] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#096a50] disabled:cursor-not-allowed disabled:opacity-70" name="decision" value="ACCEPTED" disabled={pending}>{pending ? <LoaderCircle className="animate-spin" size={16} /> : <Check size={16} />}Accept {formatPrice(offeredPrice, offeredCurrency)}</button>
        ) : decision === "REJECTED" ? (
          <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#f2d2ce] bg-white px-4 text-[14px] font-semibold text-[#b42318] hover:bg-[#fff5f3] disabled:cursor-not-allowed disabled:opacity-70" name="decision" value="REJECTED" disabled={pending}>{pending ? <LoaderCircle className="animate-spin" size={16} /> : <X size={16} />}Decline offer</button>
        ) : (
          <>
            <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0e8061] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#096a50] disabled:cursor-not-allowed disabled:opacity-70" name="decision" value="NEGOTIATION" disabled={pending}>{pending ? <LoaderCircle className="animate-spin" size={16} /> : <MessageSquareText size={16} />}Send counter-offer</button>
            <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#dce5df] bg-white px-4 text-[14px] font-semibold text-[#34443d] transition-colors hover:bg-[#f6f8f7] disabled:cursor-not-allowed disabled:opacity-70" name="decision" value="QUESTION" disabled={pending}><MessageSquareText size={16} />Ask a question first</button>
          </>
        )}
        </div>
        </form>
        </section>
      </div>

      <aside className="space-y-3">
        <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Price</h2>
          <dl className="mt-3 divide-y divide-[#edf1ee] text-[13px]">
            <SummaryLine label="Listed price" value={formatPrice(listedPrice)} />
            <SummaryLine label="Their offer" value={formatPrice(offeredPrice, offeredCurrency)} />
            <SummaryLine label="Your counter" value={Number.isFinite(Number(counterPrice)) && counterPrice ? formatPrice(Number(counterPrice)) : "—"} strong />
          </dl>
        </section>
        <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Advertiser</h2>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#dcefe4] text-[11px] font-bold text-[#0e7a5a]">{advertiserName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}</span>
            <span className="min-w-0"><span className="block truncate text-[14px] font-semibold">{advertiserName}</span><span className="mt-0.5 block text-[12px] text-[#718078]">{advertiserCountry}, member since {advertiserSinceYear}</span></span>
          </div>
          <dl className="mt-3 divide-y divide-[#edf1ee] text-[13px]">
            <SummaryLine label="Orders completed" value={String(ordersCompleted)} />
            <SummaryLine label="Orders with you" value={String(ordersWithYou)} />
            <SummaryLine label="Orders cancelled" value={String(ordersCancelled)} />
          </dl>
        </section>
      </aside>
    </div>
  );
}

function SummaryLine({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className="flex items-center justify-between gap-3 py-2.5"><dt className="text-[#68776f]">{label}</dt><dd className={strong ? "font-bold tabular-nums" : "font-semibold tabular-nums"}>{value}</dd></div>;
}

export function AdvertiserProposalResponseForm({
  requestId,
  acceptLabel = "Accept revised proposal",
  rejectLabel = "Reject proposal",
}: {
  requestId: string;
  acceptLabel?: string;
  rejectLabel?: string;
}) {
  const [state, action, pending] = useActionState<CollaborationActionState | undefined, FormData>(
    respondToRevisedProposalAction,
    undefined,
  );

  return (
    <form action={action} className="flex flex-nowrap items-center gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      {state?.message && <p className="form-error w-full" role="alert">{state.message}</p>}
      <button className="primary-button !min-h-11 !shrink-0 !rounded-full !text-[13px]" name="decision" value="ACCEPTED" disabled={pending}>{pending ? <LoaderCircle className="spinner" size={16} /> : <Check size={16} />}<span>{acceptLabel}</span></button>
      <button className="primary-button !min-h-11 !shrink-0 !rounded-full !bg-red-800 !text-[13px]" name="decision" value="REJECTED" disabled={pending}><X size={16} /><span>{rejectLabel}</span></button>
    </form>
  );
}

export function AdvertiserCancelRequestForm({ requestId }: { requestId: string }) {
  return (
    <form action={cancelCollaborationRequestAction} className="mt-3">
      <input type="hidden" name="requestId" value={requestId} />
     <button
  className="danger-button !min-h-10 !px-3.5 !text-[12px] !rounded-full"
  type="submit"
>
  <X size={15} />
  <span>Cancel request</span>
</button>
    </form>
  );
}