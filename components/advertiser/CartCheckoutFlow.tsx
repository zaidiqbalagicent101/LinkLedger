"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  Globe2,
  Bell,
  Pencil,
  Plus,
  ShoppingCart,
} from "lucide-react";
import { BuyNowButton } from "@/components/advertiser/BuyNowButton";

type LinkBrief = { targetUrl: string; anchorText: string };
type RemainingCartItem = {
  serviceId: string;
  serviceName: string;
  price: number;
  currency: string;
  websiteName: string;
};
type BriefForm = {
  topic: string;
  targetUrl: string;
  anchorText: string;
  additionalLinks: LinkBrief[];
  contentRequirements: string;
  avoid: string;
};

const draftListeners = new Map<string, Set<() => void>>();

function subscribeToDraft(key: string, listener: () => void) {
  const listeners = draftListeners.get(key) ?? new Set<() => void>();
  listeners.add(listener);
  draftListeners.set(key, listeners);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) draftListeners.delete(key);
  };
}

function getDraftSnapshot(key: string) {
  return window.localStorage.getItem(key);
}

function writeDraft(key: string, brief: BriefForm) {
  window.localStorage.setItem(key, JSON.stringify(brief));
  draftListeners.get(key)?.forEach((listener) => listener());
}

function removeDraft(key: string) {
  window.localStorage.removeItem(key);
  draftListeners.get(key)?.forEach((listener) => listener());
}

function parseDraft(value: string | null): BriefForm {
  if (!value) return emptyBrief;
  try {
    const saved = JSON.parse(value) as Partial<BriefForm>;
    return {
      ...emptyBrief,
      ...saved,
      additionalLinks: Array.isArray(saved.additionalLinks)
        ? saved.additionalLinks
        : [],
    };
  } catch {
    return emptyBrief;
  }
}

const emptyBrief: BriefForm = {
  topic: "",
  targetUrl: "",
  anchorText: "",
  additionalLinks: [],
  contentRequirements: "",
  avoid: "",
};

export function CartCheckoutFlow({
  serviceId,
  serviceName,
  price,
  currency,
  deliveryTimeDays,
  contentWritingIncluded,
  linkType,
  maximumLinks,
  publishingGuidelines,
  websiteName,
  websiteUrl,
  advertiserEmail,
  initialOrderId,
  initialPaymentStatus,
  initialPaidAt,
  remainingCartItems,
}: {
  serviceId: string;
  serviceName: string;
  price: number;
  currency: string;
  deliveryTimeDays: number;
  contentWritingIncluded: boolean;
  linkType: string;
  maximumLinks: number;
  publishingGuidelines: string | null;
  websiteName: string;
  websiteUrl: string;
  advertiserEmail: string;
  initialOrderId?: string;
  initialPaymentStatus?: string;
  initialPaidAt?: string;
  remainingCartItems: RemainingCartItem[];
}) {
  const router = useRouter();
  const [step, setStep] = useState<"brief" | "review" | "confirming" | "confirmed">(() => {
    if (!initialOrderId) return "brief";
    return initialPaymentStatus === "PAID" ? "confirmed" : "confirming";
  });
  const [orderId, setOrderId] = useState<string | undefined>(initialOrderId);
  const [paidAt, setPaidAt] = useState<string | undefined>(initialPaidAt);
  const [paymentCheckMessage, setPaymentCheckMessage] = useState<string>();
  const draftKey = `linkledger-cart-brief:${serviceId}`;
  const subscribe = useCallback(
    (listener: () => void) => subscribeToDraft(draftKey, listener),
    [draftKey],
  );
  const getSnapshot = useCallback(() => getDraftSnapshot(draftKey), [draftKey]);
  const savedDraft = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const brief = parseDraft(savedDraft);

  useEffect(() => {
    if (step === "confirmed") {
      removeDraft(draftKey);
      return;
    }
    if (step !== "confirming" || !orderId) return;

    const activeOrderId = orderId;
    let active = true;
    let timeout: ReturnType<typeof setTimeout>;
    let attempts = 0;

    async function checkPayment() {
      attempts += 1;
      try {
        const response = attempts === 1
          ? await fetch("/api/payments/status", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderId: activeOrderId }),
              cache: "no-store",
            })
          : await fetch(`/api/payments/status?orderId=${encodeURIComponent(activeOrderId)}`, {
              cache: "no-store",
            });
        const result = await response.json() as { paymentStatus?: string };
        if (result.paymentStatus === "PAID") {
          setPaidAt(new Date().toISOString());
          removeDraft(draftKey);
          setStep("confirmed");
          return;
        }
        if (result.paymentStatus === "FAILED" || result.paymentStatus === "REFUNDED") {
          setPaymentCheckMessage("Payment was not completed. Review your brief and try again.");
          setStep("review");
          return;
        }
      } catch {
        setPaymentCheckMessage("Still checking payment confirmation.");
      }

      if (active && attempts < 24) {
        timeout = setTimeout(() => void checkPayment(), 2500);
      } else if (active) {
        setPaymentCheckMessage("Payment is still being confirmed. Check My Orders shortly.");
      }
    }

    void checkPayment();
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [step, orderId, draftKey]);

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  function updateBrief<Key extends keyof BriefForm>(key: Key, value: BriefForm[Key]) {
    writeDraft(draftKey, { ...brief, [key]: value });
  }

  function updateAdditionalLink(index: number, key: keyof LinkBrief, value: string) {
    writeDraft(draftKey, {
      ...brief,
      additionalLinks: brief.additionalLinks.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    });
  }

  function handleReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStep("review");
  }

  function saveAndFinishLater() {
    router.push("/advertiser/cart");
  }

  function handleOrderPaid(paidOrderId: string) {
    setOrderId(paidOrderId);
    setPaidAt(new Date().toISOString());
    removeDraft(draftKey);
    setStep("confirmed");
    router.replace(`/advertiser/cart/${serviceId}?orderId=${paidOrderId}`);
  }

  const additionalLinkNotes = brief.additionalLinks.length
    ? `\n\nAdditional links:\n${brief.additionalLinks
        .map((item, index) => `${index + 2}. ${item.targetUrl} | ${item.anchorText}`)
        .join("\n")}`
    : "";
  const paymentBrief = {
    topic: brief.topic,
    targetUrl: brief.targetUrl,
    anchorText: brief.anchorText,
    contentRequirements: `${brief.contentRequirements}${additionalLinkNotes}`.trim(),
    additionalInstructions: brief.avoid,
  };
  const stepNumber = step === "brief" ? 1 : step === "review" ? 2 : 3;
  const paidDate = paidAt
    ? new Date(paidAt).toLocaleDateString("en", { day: "numeric", month: "long" })
    : "Today";

  return (
    <main className="min-h-screen bg-[#f1f7f3] text-[#17251f] antialiased">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {step === "review" ? (
          <button type="button" onClick={() => setStep("brief")} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#718078] hover:text-[#0e7a5a]">
            <ArrowLeft size={14} /> Brief
          </button>
        ) : (
          <Link href="/advertiser/cart" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#718078] hover:text-[#0e7a5a]">
            <ArrowLeft size={14} /> Cart
          </Link>
        )}
        <div className="flex items-center gap-2">
          <Link href="/advertiser/cart" aria-label="Shopping cart" className="grid size-9 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:text-[#0e7a5a]">
            <ShoppingCart size={15} />
          </Link>
          <Link href="/advertiser/notifications" aria-label="Notifications" className="grid size-9 place-items-center rounded-lg border border-[#dce5df] bg-white text-[#53635b] hover:text-[#0e7a5a]">
            <Bell size={15} />
          </Link>
        </div>
      </header>

      <div className="w-full px-4 pb-10 sm:px-6 lg:px-8">
        {step === "confirmed" || step === "confirming" ? (
          <>
            <h1 className="text-[24px] font-bold">{step === "confirmed" ? "Order placed" : "Confirming your payment"}</h1>
            <p className="mt-1 text-[13px] text-[#718078]">
              {orderId ? `LL-${orderId.slice(-6).toUpperCase()}${step === "confirmed" ? `, paid on ${paidDate}` : ""}` : "Your payment was received"}
            </p>
            <ProgressSteps current={3} />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#cce6d7] bg-[#e5f5ec] px-4 py-3 text-[#16734e]">
              <div className="flex items-start gap-2">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                <div>
                  <p className="text-[13px] font-semibold">{step === "confirmed" ? `Payment received: ${formatPrice(price)}` : "Payment confirmation is in progress"}</p>
                  <p className="mt-0.5 text-[11px] text-[#386a53]">{step === "confirmed" ? `Your receipt is ready for ${advertiserEmail}. ${websiteName} has your brief.` : paymentCheckMessage ?? "We are verifying your payment with the provider."}</p>
                </div>
              </div>
              {step === "confirmed" && orderId && (
                <a
                  href={`/api/payments/receipt?orderId=${encodeURIComponent(orderId)}`}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#cfe0d5] bg-white px-3 text-[11px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]"
                >
                  Download receipt
                </a>
              )}
            </div>
            {paymentCheckMessage && step === "confirming" && <p className="mt-2 text-[11px] text-[#718078]" role="status">{paymentCheckMessage}</p>}
            <div className="mt-5 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_290px]">
              <section className="rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
                <h2 className="text-[14px] font-semibold">What happens next</h2>
                <ol className="mt-4 space-y-4">
                  <TimelineItem complete={step === "confirmed"} title="Paid" detail={step === "confirmed" ? "Today" : "Waiting for payment confirmation"} />
                  <TimelineItem title={`${websiteName} starts work`} detail={`They usually start within a day · ${deliveryTimeDays} days delivery`} />
                  <TimelineItem title="You review the draft" detail="Approve it or ask for changes" />
                  <TimelineItem title="Article goes live" detail="The publisher shares the live URL" />
                  <TimelineItem title="You confirm the live link" detail="This releases the payment to the publisher" />
                </ol>
                <div className="mt-5 flex flex-wrap gap-2">
                  {orderId && <Link href={`/advertiser/orders/${orderId}`} className="inline-flex min-h-10 items-center rounded-lg bg-[#0e7a5a] px-4 text-[12px] font-semibold !text-white hover:bg-[#0a6149]">View order</Link>}
                  <Link href="/advertiser/orders" className="inline-flex min-h-10 items-center rounded-lg border border-[#dce7e0] px-4 text-[12px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]">See where your money is</Link>
                </div>
              </section>
              {remainingCartItems.length > 0 && (
                <aside className="rounded-xl border border-[#dfe7e2] bg-white p-4">
                  <h2 className="text-[13px] font-semibold">Still in your cart</h2>
                  <div className="mt-3 space-y-3">
                    {remainingCartItems.map((item) => (
                      <div key={item.serviceId}>
                        <article className="flex items-center gap-2.5">
                          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e2eaf7] text-[10px] font-bold text-[#3d6196]">{item.websiteName.trim().slice(0, 2).toUpperCase()}</div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-semibold">{item.serviceName}</p>
                            <p className="truncate text-[10px] text-[#718078]">{item.websiteName}, {new Intl.NumberFormat("en", { style: "currency", currency: item.currency }).format(item.price)}</p>
                          </div>
                        </article>
                        <Link href={`/advertiser/cart/${item.serviceId}`} className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-lg border border-[#dce7e0] text-[11px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]">
                          Continue to brief
                        </Link>
                      </div>
                    ))}
                  </div>
                </aside>
              )}
            </div>
          </>
        ) : (
          <>
            <h1 className="text-[24px] font-bold">{step === "brief" ? "Write your brief" : "Review and pay"}</h1>
            <p className="mt-1 text-[13px] text-[#718078]">
              {step === "brief" ? `${websiteName} starts from this. You can edit it until they start work.` : "Check your brief and choose how to pay."}
            </p>
            <ProgressSteps current={stepNumber} />

            <div className="mt-5 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div className="min-w-0 space-y-3">
                {step === "brief" ? (
                  <form onSubmit={handleReview} className="rounded-xl border border-[#dfe7e2] bg-white p-4 sm:p-5">
                    <label className="block text-[11px] font-semibold text-[#34443d]">
                      Article topic
                      <input value={brief.topic} onChange={(event) => updateBrief("topic", event.target.value)} required maxLength={191} className="mt-1.5 h-10 w-full rounded-lg border border-[#d5ded8] px-3 text-[12px] font-normal" />
                    </label>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="block text-[11px] font-semibold text-[#34443d]">
                        Target URL
                        <input type="url" value={brief.targetUrl} onChange={(event) => updateBrief("targetUrl", event.target.value)} required maxLength={2048} placeholder="https://example.com/page" className="mt-1.5 h-10 w-full rounded-lg border border-[#d5ded8] px-3 text-[12px] font-normal" />
                      </label>
                      <label className="block text-[11px] font-semibold text-[#34443d]">
                        Anchor text
                        <input value={brief.anchorText} onChange={(event) => updateBrief("anchorText", event.target.value)} required maxLength={191} className="mt-1.5 h-10 w-full rounded-lg border border-[#d5ded8] px-3 text-[12px] font-normal" />
                      </label>
                    </div>

                    {brief.additionalLinks.map((item, index) => (
                      <div key={index} className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="block text-[11px] font-semibold text-[#34443d]">
                          Link {index + 2} URL
                          <input type="url" value={item.targetUrl} onChange={(event) => updateAdditionalLink(index, "targetUrl", event.target.value)} required maxLength={2048} placeholder="https://example.com/page" className="mt-1.5 h-10 w-full rounded-lg border border-[#d5ded8] px-3 text-[12px] font-normal" />
                        </label>
                        <label className="block text-[11px] font-semibold text-[#34443d]">
                          Link {index + 2} anchor text
                          <input value={item.anchorText} onChange={(event) => updateAdditionalLink(index, "anchorText", event.target.value)} required maxLength={191} className="mt-1.5 h-10 w-full rounded-lg border border-[#d5ded8] px-3 text-[12px] font-normal" />
                        </label>
                      </div>
                    ))}

                    {brief.additionalLinks.length + 1 < maximumLinks && (
                      <button
                        type="button"
                        onClick={() => updateBrief("additionalLinks", [...brief.additionalLinks, { targetUrl: "", anchorText: "" }])}
                        className="mt-3 inline-flex min-h-8 items-center gap-1.5 px-2 text-[11px] font-semibold text-[#0e7a5a] hover:text-[#0a6149]"
                      >
                        <Plus size={14} /> Add another link
                      </button>
                    )}

                    <label className="mt-4 block text-[11px] font-semibold text-[#34443d]">
                      What should the article cover?
                      <textarea value={brief.contentRequirements} onChange={(event) => updateBrief("contentRequirements", event.target.value)} rows={4} maxLength={5000} className="mt-1.5 w-full rounded-lg border border-[#d5ded8] px-3 py-2 text-[12px] font-normal" />
                    </label>
                    <label className="mt-3 block text-[11px] font-semibold text-[#34443d]">
                      Anything to avoid? <span className="font-normal text-[#82918b]">(optional)</span>
                      <textarea value={brief.avoid} onChange={(event) => updateBrief("avoid", event.target.value)} rows={2} maxLength={5000} className="mt-1.5 w-full rounded-lg border border-[#d5ded8] px-3 py-2 text-[12px] font-normal" />
                    </label>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="submit" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#0e7a5a] px-4 text-[12px] font-semibold text-white hover:bg-[#0a6149]">Review and pay</button>
                      <button type="button" onClick={saveAndFinishLater} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#dce7e0] px-4 text-[12px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]">Save and finish later</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <section className="rounded-xl border border-[#dfe7e2] bg-white p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="text-[13px] font-semibold">Brief</h2>
                        <button type="button" onClick={() => setStep("brief")} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#dce7e0] px-3 text-[11px] font-semibold text-[#34443d] hover:bg-[#f6f8f7]"><Pencil size={13} /> Edit</button>
                      </div>
                      <dl className="mt-4 grid gap-4 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
                        <ReviewField label="Topic" value={brief.topic} />
                        <ReviewField label="Target URL" value={brief.targetUrl} />
                        <ReviewField label="Anchor text" value={brief.anchorText} />
                        <ReviewField label="Avoid" value={brief.avoid || "None"} />
                        {brief.additionalLinks.map((item, index) => <ReviewField key={index} label={`Link ${index + 2}`} value={`${item.targetUrl} · ${item.anchorText}`} />)}
                      </dl>
                      {brief.contentRequirements && <p className="mt-4 border-t border-[#edf1ee] pt-3 text-[11px] leading-5 text-[#53635b]"><strong className="block text-[#34443d]">Content requirements</strong>{brief.contentRequirements}</p>}
                    </section>
                    <section className="rounded-xl border border-[#dfe7e2] bg-white p-4 sm:p-5">
                      <h2 className="text-[13px] font-semibold">Payment method</h2>
                      <BuyNowButton
                        serviceId={serviceId}
                        brief={paymentBrief}
                        showProviderOptions
                        initialProvider="STRIPE"
                        payLabel={`Pay ${formatPrice(price)}`}
                        onPaid={handleOrderPaid}
                      />
                      <p className="mt-3 text-[11px] text-[#718078]">LinkLedger holds your payment until you confirm the live link.</p>
                    </section>
                  </>
                )}
              </div>

              <aside className="space-y-3">
                <section className="rounded-xl border border-[#dfe7e2] bg-white p-4">
                  <h2 className="text-[13px] font-semibold">Your order</h2>
                  <div className="mt-3 flex items-start gap-2.5">
                    <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e3f0e9] text-[10px] font-bold text-[#0e7a5a]">{websiteName.trim().slice(0, 2).toUpperCase()}</div>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold">{serviceName}</p>
                      <a href={websiteUrl} target="_blank" rel="noreferrer" className="mt-0.5 block truncate text-[10px] text-[#718078] hover:text-[#0e7a5a]">{websiteName}</a>
                    </div>
                  </div>
                  <dl className="mt-4 divide-y divide-[#edf1ee] text-[11px]">
                    <SummaryRow label="Delivery" value={`${deliveryTimeDays} days`} />
                    <SummaryRow label="Links" value={`${maximumLinks} ${linkType.toLowerCase()}`} />
                    <SummaryRow label="Writing" value={contentWritingIncluded ? "Included" : "Not included"} />
                    <SummaryRow label="Total" value={formatPrice(price)} strong />
                  </dl>
                </section>
                <section className="rounded-xl border border-[#dfe7e2] bg-white p-4">
                      <h2 className="inline-flex items-center gap-2 text-[12px] font-semibold"><Globe2 size={14} className="text-[#0e7a5a]" /> Publisher guidelines</h2>
                  <p className="mt-2 text-[11px] leading-5 text-[#53635b]">{publishingGuidelines?.trim() || "No publisher guidelines provided."}</p>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function ProgressSteps({ current }: { current: number }) {
  const labels = ["Brief", "Review and pay", "Confirmed"];
  return (
    <ol className="mt-5 flex max-w-[410px] items-center gap-2 text-[11px] text-[#68776f]">
      {labels.map((label, index) => {
        const number = index + 1;
        const complete = number < current;
        const active = number === current;
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
            <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${complete || active ? "bg-[#0e7a5a] text-white" : "bg-[#e4ebe6] text-[#68776f]"}`}>
              {complete ? <Check size={13} /> : number}
            </span>
            <span className={active ? "font-semibold text-[#20372d]" : "truncate"}>{label}</span>
            {number < labels.length && <span className="h-px min-w-3 flex-1 bg-[#cbd9d0]" />}
          </li>
        );
      })}
    </ol>
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className="flex items-center justify-between gap-2 py-2"><dt className="text-[#68776f]">{label}</dt><dd className={strong ? "font-bold tabular-nums" : "font-semibold"}>{value}</dd></div>;
}

function ReviewField({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-[#82918b]">{label}</dt><dd className="mt-1 break-words font-medium text-[#20372d]">{value}</dd></div>;
}

function TimelineItem({ complete = false, title, detail }: { complete?: boolean; title: string; detail: string }) {
  return <li className="flex items-start gap-3"><span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${complete ? "border-[#0e7a5a] bg-[#0e7a5a] text-white" : "border-[#cfe0d5] text-[#0e7a5a]"}`}>{complete ? <Check size={12} /> : <Clock3 size={12} />}</span><div><p className="text-[12px] font-semibold">{title}</p><p className="mt-0.5 text-[10px] text-[#718078]">{detail}</p></div></li>;
}