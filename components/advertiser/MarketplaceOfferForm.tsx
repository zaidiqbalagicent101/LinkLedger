"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Send } from "lucide-react";
import {
  createCollaborationRequestAction,
  type CollaborationActionState,
} from "@/lib/collaboration-actions";

type CurrencyOption = { value: string; label: string };

export function MarketplaceOfferForm({
  websiteId,
  serviceId,
  serviceName,
  websiteName,
  listedPrice,
  listedCurrency,
  deliveryTimeDays,
  currencyOptions,
}: {
  websiteId: string;
  serviceId: string;
  serviceName: string;
  websiteName: string;
  listedPrice: number;
  listedCurrency: string;
  deliveryTimeDays: number;
  currencyOptions: CurrencyOption[];
}) {
  const [state, formAction, pending] = useActionState<
    CollaborationActionState | undefined,
    FormData
  >(createCollaborationRequestAction, undefined);
  const [amount, setAmount] = useState(listedPrice.toFixed(2));
  const [currency, setCurrency] = useState(listedCurrency);
  const difference = Number(amount) - listedPrice;
  const formatPrice = (value: number, currencyCode: string) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const fieldClass = "mt-2 h-12 w-full rounded-lg border border-[#d5ded8] bg-white px-3.5 text-[14px] font-normal text-[#17251f] outline-none transition focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";
  const labelClass = "block text-[13px] font-semibold text-[#34443d]";

  return (
    <form action={formAction} className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <input type="hidden" name="serviceId" value={serviceId} />
      {state?.message && <p className="lg:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-[#b42318]" role="alert">{state.message}</p>}

      <div className="min-w-0 space-y-3">
        <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
          <h2 className="text-[17px] font-semibold">Offer</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <label className={labelClass}>
              Your offer
              <input
                name="proposedBudget"
                type="number"
                min="0.01"
                max="99999999.99"
                step="0.01"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={fieldClass}
                aria-invalid={Boolean(state?.errors?.proposedBudget)}
              />
              {state?.errors?.proposedBudget && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.proposedBudget}</span>}
            </label>
            <label className={labelClass}>
              Currency
              <select
                name="proposedCurrency"
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                className={fieldClass}
              >
                {currencyOptions.map((option) => <option key={option.value} value={option.value}>{option.value}</option>)}
              </select>
              {state?.errors?.proposedCurrency && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.proposedCurrency}</span>}
            </label>
            <label className={labelClass}>
              Delivery (days)
              <input
                name="proposedDeliveryDays"
                type="number"
                min="1"
                max="365"
                step="1"
                required
                defaultValue={deliveryTimeDays}
                className={fieldClass}
                aria-invalid={Boolean(state?.errors?.proposedDeliveryDays)}
              />
              {state?.errors?.proposedDeliveryDays && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.proposedDeliveryDays}</span>}
            </label>
          </div>
          <label className={`${labelClass} mt-4`}>
            Why this price? <span className="font-normal text-[#82918b]">(optional)</span>
            <textarea name="offerReason" rows={3} maxLength={5000} className="mt-2 w-full rounded-lg border border-[#d5ded8] px-3.5 py-2.5 text-[14px] font-normal text-[#17251f] outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10" />
            {state?.errors?.offerReason && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.offerReason}</span>}
          </label>
        </section>

        <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
          <h2 className="text-[17px] font-semibold">Brief</h2>
          <label className={`${labelClass} mt-3`}>
            Article topic
            <input name="topic" required maxLength={191} className={fieldClass} aria-invalid={Boolean(state?.errors?.topic)} />
            {state?.errors?.topic && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.topic}</span>}
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              Target URL
              <input name="targetUrl" type="url" required maxLength={2048} placeholder="https://example.com/page" className={fieldClass} aria-invalid={Boolean(state?.errors?.targetUrl)} />
              {state?.errors?.targetUrl && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.targetUrl}</span>}
            </label>
            <label className={labelClass}>
              Anchor text
              <input name="anchorText" required maxLength={191} className={fieldClass} aria-invalid={Boolean(state?.errors?.anchorText)} />
              {state?.errors?.anchorText && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.anchorText}</span>}
            </label>
          </div>
          <label className={`${labelClass} mt-3`}>
            What should the article cover?
            <textarea name="contentRequirements" rows={4} maxLength={5000} className="mt-2 w-full rounded-lg border border-[#d5ded8] px-3.5 py-2.5 text-[14px] font-normal text-[#17251f] outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10" />
            {state?.errors?.contentRequirements && <span className="mt-1 block font-normal text-[#b42318]">{state.errors.contentRequirements}</span>}
          </label>
        </section>

        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#0e7a5a] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#0a6149] disabled:cursor-not-allowed disabled:opacity-70">
            {pending ? <LoaderCircle className="animate-spin" size={15} /> : <Send size={14} />}
            {pending ? "Sending offer..." : "Send offer"}
          </button>
          <Link href={`/advertiser/marketplace/${websiteId}`} className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#dce7e0] bg-white px-5 text-[14px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]">Cancel</Link>
        </div>
      </div>

      <aside className="space-y-3">
        <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
          <h2 className="text-[15px] font-semibold">Compared with the listing</h2>
          <div className="mt-4 flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#dcefe4] text-[12px] font-bold text-[#0e7a5a]">{websiteName.trim().slice(0, 2).toUpperCase()}</div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{serviceName}</p>
              <p className="truncate text-[12px] text-[#718078]">{websiteName}</p>
            </div>
          </div>
          <dl className="mt-4 divide-y divide-[#edf1ee] text-[13px]">
            <ComparisonRow label="Listed price" value={formatPrice(listedPrice, listedCurrency)} />
            <ComparisonRow label="Your offer" value={Number.isFinite(Number(amount)) && amount ? formatPrice(Number(amount), currency) : "—"} />
            <ComparisonRow
              label="Difference"
              value={currency !== listedCurrency
                ? "Different currency"
                : !amount || !Number.isFinite(difference)
                  ? "—"
                  : difference < 0
                    ? `${formatPrice(Math.abs(difference), currency)} less`
                    : difference > 0
                      ? `${formatPrice(difference, currency)} more`
                      : "Same as listing"}
              strong
            />
          </dl>
        </section>

        <section className="rounded-xl border border-[#dfe7e2] bg-white p-5">
          <h2 className="text-[15px] font-semibold">How offers work</h2>
          <ol className="mt-4 space-y-3">
            <OfferStep active title="Send your offer" detail="You pay nothing yet" />
            <OfferStep title="Publisher replies" detail="Accept, counter or decline" />
            <OfferStep title="Pay to start" detail="Only once you both agree" />
          </ol>
        </section>
      </aside>
    </form>
  );
}

function ComparisonRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className="flex items-center justify-between gap-3 py-3"><dt className="text-[#68776f]">{label}</dt><dd className={strong ? "text-right text-[13px] font-bold tabular-nums" : "text-right text-[13px] font-semibold tabular-nums"}>{value}</dd></div>;
}

function OfferStep({ active = false, title, detail }: { active?: boolean; title: string; detail: string }) {
  return <li className="flex items-start gap-3"><span className={`mt-1 grid size-6 shrink-0 place-items-center rounded-full border-2 ${active ? "border-[#0e8b68]" : "border-[#d5e0d9]"}`} /><span><span className="block text-[13px] font-semibold text-[#34443d]">{title}</span><span className="mt-1 block text-[12px] text-[#718078]">{detail}</span></span></li>;
}