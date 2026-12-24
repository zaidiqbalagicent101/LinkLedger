"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock3,
  Check,
  CheckCircle2,
  FileText,
  Image,
  Link2,
  LoaderCircle,
  PenLine,
  XCircle,
  Star,
} from "lucide-react";
import {
  createPublisherServiceAction,
  type PublisherServiceActionState,
} from "@/lib/publisher-service-actions";
import {
  serviceLinkTypeOptions,
  serviceTypeOptions,
} from "@/components/publisher/service-options";

type ServiceType = (typeof serviceTypeOptions)[number]["value"];
type WizardStep = 1 | 2 | 3 | 4;

const typeDetails: Record<ServiceType, { description: string; icon: typeof FileText }> = {
  GUEST_POST: {
    description: "The advertiser sends a finished article. You edit and publish it.",
    icon: FileText,
  },
  SPONSORED_ARTICLE: {
    description: "You write and publish an article about the advertiser's topic.",
    icon: PenLine,
  },
  LINK_INSERTION: {
    description: "You add a link to an article that is already live.",
    icon: Link2,
  },
  BANNER_ADVERTISEMENT: {
    description: "You show an image advert for a set number of days.",
    icon: Image,
  },
};

const inputClass =
  "h-10 w-full rounded-xl border border-[#d5e0da] bg-white px-3 text-[13px] text-[#203d33] outline-none transition-colors placeholder:text-[#929f98] hover:border-[#a8c9b7] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";
const textareaClass =
  "min-h-[96px] w-full resize-y rounded-xl border border-[#d5e0da] bg-white px-3 py-2.5 text-[13px] leading-5 text-[#203d33] outline-none placeholder:text-[#929f98] hover:border-[#a8c9b7] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]";

function money(value: string, currency: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return `${currency} —`;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function PublisherServiceWizard({
  websiteId,
  websiteName,
  websiteApprovalStatus,
  currencyOptions,
  websiteCategory = "Publisher service",
  websiteVisits,
  domainRating,
  domainAuthority,
}: {
  websiteId: string;
  websiteName: string;
  websiteApprovalStatus: "PENDING" | "APPROVED" | "REJECTED";
  currencyOptions: { value: string; label: string }[];
  websiteCategory?: string;
  websiteVisits?: string;
  domainRating?: string | number;
  domainAuthority?: string | number;
}) {
  const [state, action, pending] = useActionState<
    PublisherServiceActionState | undefined,
    FormData
  >(createPublisherServiceAction, undefined);
  const [step, setStep] = useState<WizardStep>(1);
  const [serviceType, setServiceType] = useState<ServiceType>("GUEST_POST");
  const [serviceName, setServiceName] = useState("Guest post");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [deliveryTimeDays, setDeliveryTimeDays] = useState("5");
  const [linkType, setLinkType] = useState("DOFOLLOW");
  const [maximumLinks, setMaximumLinks] = useState("1");
  const [contentWritingIncluded, setContentWritingIncluded] = useState(false);
  const [homepageLinkAvailable, setHomepageLinkAvailable] = useState(false);
  const [publishingGuidelines, setPublishingGuidelines] = useState("");
  const [additionalConditions, setAdditionalConditions] = useState("");
  const [stepError, setStepError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const servicesUrl = `/publisher/websites/${websiteId}/services`;

  const fieldFor = (name: string) =>
    formRef.current?.elements.namedItem(name) as
      | HTMLInputElement
      | HTMLSelectElement
      | HTMLTextAreaElement
      | null;

  const invalidStep = (target: WizardStep) => {
    if (target === 1) return null;
    const requiredNames =
      target === 2
        ? ["serviceName", "description", "price", "currency", "deliveryTimeDays"]
        : target === 3 && serviceType !== "BANNER_ADVERTISEMENT"
          ? ["linkType", "maximumLinks"]
          : target === 3
            ? ["linkType"]
            : [
                "serviceName",
                "description",
                "price",
                "currency",
                "deliveryTimeDays",
                "linkType",
                ...(serviceType === "BANNER_ADVERTISEMENT" ? [] : ["maximumLinks"]),
              ];

    for (const name of requiredNames) {
      const field = fieldFor(name);
      if (field && !field.checkValidity()) {
        return {
          field,
          step:
            target === 4
              ? ((name === "linkType" || name === "maximumLinks" ? 3 : 2) as WizardStep)
              : target,
        };
      }
    }
    return null;
  };

  const advance = () => {
    const invalid = invalidStep(step);
    if (invalid) {
      setStepError("Complete the required fields before continuing.");
      invalid.field.reportValidity();
      return;
    }
    setStepError("");
    setStep((current) => Math.min(4, current + 1) as WizardStep);
  };

  const selectType = (type: ServiceType) => {
    setServiceType(type);
    setServiceName(serviceTypeOptions.find((option) => option.value === type)?.label ?? "");
    if (type === "BANNER_ADVERTISEMENT") {
      setLinkType("NOT_APPLICABLE");
      setMaximumLinks("");
    } else if (serviceType === "BANNER_ADVERTISEMENT") {
      setLinkType("DOFOLLOW");
      setMaximumLinks("1");
    }
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (step !== 4) {
      event.preventDefault();
      advance();
      return;
    }
    const invalid = invalidStep(4);
    if (invalid) {
      event.preventDefault();
      setStepError("Review the required details before publishing.");
      setStep(invalid.step);
      requestAnimationFrame(() => invalid.field.reportValidity());
    }
  };

  const steps = ["Type", "Details and price", "Rules", "Publish"] as const;
  const displayedType =
    serviceTypeOptions.find((option) => option.value === serviceType)?.label ?? "Service";
  const websiteApproved = websiteApprovalStatus === "APPROVED";
  const websiteRejected = websiteApprovalStatus === "REJECTED";
  const ApprovalIcon = websiteApproved ? CheckCircle2 : websiteRejected ? XCircle : Clock3;
  const publishActionLabel = websiteApproved ? "Publish service" : "Save service";
  const hasStats =
    Boolean(websiteVisits) || domainRating !== undefined || domainAuthority !== undefined;

  return (
    <div className="min-h-full w-full bg-[#f4f8f6] px-5 pb-12 pt-6 sm:px-8 lg:px-8">
      <Link
        href={servicesUrl}
        className={`inline-flex items-center gap-2 text-[13px] font-medium text-[#52645d] hover:text-[#0e7a5a] ${focusRing}`}
      >
        <ArrowLeft size={15} /> Services
      </Link>
      <h1 className="mt-2.5 text-[28px] font-bold leading-tight tracking-tight text-[#12211c]">
        {step === 1
          ? "Add a service"
          : step === 2
            ? `${displayedType}: details and price`
            : step === 3
              ? `${displayedType}: rules`
              : "Check and publish"}
      </h1>
      <p className="mt-1 text-[13px] text-[#52645d]">For {websiteName}</p>

      <ol
        aria-label="Service setup steps"
        className="mt-6 flex max-w-[680px] items-center gap-3 overflow-x-auto pb-1 text-xs sm:gap-4"
      >
        {steps.map((label, index) => {
          const number = index + 1;
          const done = number < step;
          const current = number === step;
          return (
            <li key={label} className="flex shrink-0 items-center gap-2">
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`h-[1.5px] min-w-8 flex-1 sm:min-w-12 ${
                    done || current ? "bg-[#0e7a5a]" : "bg-[#d8e3dd]"
                  }`}
                />
              )}
              <span
                className={`flex shrink-0 items-center gap-2 ${
                  current || done ? "font-bold text-[#12211c]" : "text-[#718078]"
                }`}
              >
                <span
                  className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${
                    current || done
                      ? "bg-[#0e7a5a] text-white"
                      : "bg-[#e6ece8] text-[#718078]"
                  }`}
                >
                  {done ? <Check size={13} strokeWidth={2.5} /> : number}
                </span>
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      <form ref={formRef} action={action} onSubmit={onSubmit} noValidate>
        <input type="hidden" name="websiteId" value={websiteId} />
        {state?.message && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" /> {state.message}
          </div>
        )}
        {stepError && (
          <p className="mt-4 text-xs font-medium text-red-700" role="alert">
            {stepError}
          </p>
        )}

        <div className={`mt-5 grid items-start gap-5 ${
          step === 1 ? "grid-cols-1" : "lg:grid-cols-[minmax(0,1fr)_280px]"
        }`}>
          <section
            className="min-w-0 rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5"
            hidden={step !== 1}
          >
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {serviceTypeOptions.map((option) => {
                const details = typeDetails[option.value];
                const Icon = details.icon;
                const selected = serviceType === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex min-h-[148px] w-full flex-col cursor-pointer rounded-2xl border p-4 transition-colors ${
                      selected
                        ? "border-2 border-[#0e7a5a] bg-[#f2f8f4]"
                        : "border-[#dce5df] bg-white hover:border-[#b8d5c8]"
                    }`}
                  >
                    <span className="grid size-10 place-items-center rounded-xl bg-[#e6f3ec] text-[#168869]">
                      <Icon size={18} />
                    </span>
                    <span className="mt-3 flex items-center gap-2 text-[13px] font-bold text-[#203d33]">
                      <input
                        type="radio"
                        name="serviceType"
                        value={option.value}
                        checked={selected}
                        onChange={() => selectType(option.value)}
                        className="size-4 accent-[#0e7a5a]"
                      />
                      {option.label === "Banner advertisement" ? "Banner" : option.label}
                    </span>
                    <span className="mt-1 block pl-6 text-[11px] leading-4 text-[#718078]">
                      {details.description}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          <section
            className="min-w-0 rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5"
            hidden={step !== 2}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block sm:col-span-2 lg:col-span-3">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                  Service name
                </span>
                <input
                  className={inputClass}
                  name="serviceName"
                  value={serviceName}
                  onChange={(event) => setServiceName(event.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>
              <label className="block sm:col-span-2 lg:col-span-3">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                  What the advertiser gets
                </span>
                <textarea
                  className={textareaClass}
                  name="description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  minLength={10}
                  maxLength={5000}
                  required
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                  Price
                </span>
                <input
                  className={inputClass}
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  required
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                  Currency
                </span>
                <select
                  className={inputClass}
                  name="currency"
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                  required
                >
                  {currencyOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                  Delivery time (days)
                </span>
                <input
                  className={inputClass}
                  name="deliveryTimeDays"
                  type="number"
                  min="1"
                  step="1"
                  value={deliveryTimeDays}
                  onChange={(event) => setDeliveryTimeDays(event.target.value)}
                  required
                />
              </label>
            </div>
          </section>

          <section className="min-w-0 space-y-4" hidden={step !== 3}>
            {serviceType !== "BANNER_ADVERTISEMENT" && (
              <div className="rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5">
                <h2 className="text-[13px] font-bold text-[#203d33]">Links</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                      Link type
                    </span>
                    <select
                      className={inputClass}
                      name="linkType"
                      value={linkType}
                      onChange={(event) => setLinkType(event.target.value)}
                      required
                    >
                      {serviceLinkTypeOptions
                        .filter((option) => option.value !== "NOT_APPLICABLE")
                        .map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                      Maximum links
                    </span>
                    <input
                      className={inputClass}
                      name="maximumLinks"
                      type="number"
                      min="1"
                      step="1"
                      value={maximumLinks}
                      onChange={(event) => setMaximumLinks(event.target.value)}
                      required
                    />
                  </label>
                </div>
                <label className="mt-4 flex items-start gap-2.5 text-xs font-semibold text-[#203d33]">
                  <input
                    type="checkbox"
                    name="contentWritingIncluded"
                    checked={contentWritingIncluded}
                    onChange={(event) => setContentWritingIncluded(event.target.checked)}
                    className="mt-0.5 size-4 accent-[#0e7a5a]"
                  />
                  <span>
                    We write the article{" "}
                    <span className="mt-0.5 block font-normal text-[#718078]">
                      Off for guest posts. The advertiser supplies it.
                    </span>
                  </span>
                </label>
                <label className="mt-3 flex items-start gap-2.5 text-xs font-semibold text-[#203d33]">
                  <input
                    type="checkbox"
                    name="homepageLinkAvailable"
                    checked={homepageLinkAvailable}
                    onChange={(event) => setHomepageLinkAvailable(event.target.checked)}
                    className="mt-0.5 size-4 accent-[#0e7a5a]"
                  />
                  Homepage link available
                </label>
              </div>
            )}
            <div className="rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5">
              <h2 className="text-[13px] font-bold text-[#203d33]">Rules</h2>
              <label className="mt-4 block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                  Publishing guidelines
                </span>
                <textarea
                  className={textareaClass}
                  name="publishingGuidelines"
                  value={publishingGuidelines}
                  onChange={(event) => setPublishingGuidelines(event.target.value)}
                  maxLength={5000}
                />
              </label>
              <label className="mt-4 block">
                <span className="mb-1.5 block text-[12px] font-semibold text-[#263d33]">
                  Extra conditions (optional)
                </span>
                <textarea
                  className={textareaClass}
                  name="additionalConditions"
                  value={additionalConditions}
                  onChange={(event) => setAdditionalConditions(event.target.value)}
                  maxLength={5000}
                />
              </label>
            </div>
            {serviceType === "BANNER_ADVERTISEMENT" && (
              <>
                <input type="hidden" name="linkType" value="NOT_APPLICABLE" />
                <input type="hidden" name="maximumLinks" value="" />
                <input
                  type="hidden"
                  name="contentWritingIncluded"
                  value={String(contentWritingIncluded)}
                />
                <input
                  type="hidden"
                  name="homepageLinkAvailable"
                  value={String(homepageLinkAvailable)}
                />
              </>
            )}
          </section>

          <section className="min-w-0 space-y-4" hidden={step !== 4}>
            <div className="rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[15px] font-bold text-[#12211c]">Your service</h2>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={`inline-flex h-9 items-center justify-center rounded-lg border border-[#d5e0da] bg-white px-4 text-xs font-bold text-[#12211c] transition-colors hover:bg-[#f4f8f6] ${focusRing}`}
                >
                  Edit
                </button>
              </div>

              <dl className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ["Type", displayedType],
                  ["Price", money(price, currency)],
                  ["Delivery", `${deliveryTimeDays || "—"} days`],
                  [
                    "Links",
                    serviceType === "BANNER_ADVERTISEMENT"
                      ? "Not applicable"
                      : `${maximumLinks || "—"}, ${linkType.toLowerCase()}`,
                  ],
                  [
                    "Writing",
                    contentWritingIncluded
                      ? "You write the article"
                      : "Advertiser supplies it",
                  ],
                  ["Homepage link", homepageLinkAvailable ? "Yes" : "No"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[11px] font-medium text-[#718078]">{label}</dt>
                    <dd className="mt-1 text-[13px] font-bold text-[#12211c]">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-medium text-[#718078]">Description</p>
                  <p className="mt-1 text-[13px] font-semibold leading-5 text-[#12211c]">
                    {description || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#718078]">Guidelines</p>
                  <p className="mt-1 text-[13px] font-semibold leading-5 text-[#12211c]">
                    {publishingGuidelines || "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 ${websiteApproved ? "border-[#c9e6d7] bg-[#e6f4ec]" : websiteRejected ? "border-[#f0d2cd] bg-[#fff4f2]" : "border-[#f0dfc9] bg-[#fff8ef]"}`}>
              <ApprovalIcon size={17} className={`mt-0.5 shrink-0 ${websiteApproved ? "text-[#0e7a5a]" : websiteRejected ? "text-[#a33d31]" : "text-[#9c6621]"}`} />
              <div>
                <p className={`text-[13px] font-bold ${websiteApproved ? "text-[#0e7a5a]" : websiteRejected ? "text-[#a33d31]" : "text-[#895b27]"}`}>
                  {websiteApproved
                    ? `${websiteName} is approved`
                    : websiteRejected
                      ? `${websiteName} is not approved by admin`
                      : `${websiteName} is awaiting admin approval`}
                </p>
                <p className={`mt-0.5 text-[12px] ${websiteApproved ? "text-[#355449]" : websiteRejected ? "text-[#844c44]" : "text-[#795e35]"}`}>
                  {websiteApproved
                    ? "This service appears in the marketplace as soon as you publish."
                    : websiteRejected
                      ? "This service will stay hidden from advertisers until your website is approved. Check your website review for details."
                      : "You can save the service now, but advertisers cannot see or order it until your website is approved."}
                </p>
              </div>
            </div>
          </section>

          {step === 2 && (
            <aside className="rounded-2xl border border-[#e0e7e3] bg-white p-5">
              <h2 className="text-[13px] font-bold text-[#203d33]">What you earn</h2>
              <div className="mt-4 flex items-center justify-between text-xs text-[#52645d]">
                <span>Advertiser pays</span>
                <strong className="text-[#203d33]">{money(price, currency)}</strong>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#edf0ee] pt-3 text-xs text-[#52645d]">
                <span>You receive</span>
                <strong className="text-[#203d33]">{money(price, currency)}</strong>
              </div>
              <p className="mt-4 text-xs leading-5 text-[#718078]">
                The payment is held until the advertiser confirms the live article.
              </p>
            </aside>
          )}

          {step === 3 && (
            <aside className="rounded-2xl border border-[#e0e7e3] bg-white p-5">
              <h2 className="text-[13px] font-bold text-[#203d33]">Why this matters</h2>
              <p className="mt-2 text-xs leading-5 text-[#718078]">
                The advertiser sees these rules before paying. If an order breaks them,
                you can ask for changes or cancel.
              </p>
            </aside>
          )}

          {step === 4 && (
            <aside className="min-w-0">
              <h2 className="mb-2.5 text-[13px] font-bold text-[#12211c]">
                Marketplace preview
              </h2>
              <div className="overflow-hidden rounded-2xl border border-[#dce5df] bg-white">
                <div className="bg-[#cfe5d9] px-4 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-medium text-[#2c5e4b]">
                      {websiteCategory}
                    </p>
                    <Star size={16} className="shrink-0 text-[#174c3b]" />
                  </div>
                  <h3 className="mt-3 text-[18px] font-bold tracking-tight text-[#174c3b]">
                    {websiteName}
                  </h3>
                </div>
                <div className="p-4">
                  <p className="text-[14px] font-bold text-[#12211c]">
                    {serviceName || displayedType}
                  </p>
                  <p className="mt-1 text-[11px] text-[#718078]">
                    {displayedType}, {deliveryTimeDays} days
                  </p>
                  {hasStats && (
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#52645d]">
                      {websiteVisits && (
                        <span>
                          <strong className="text-[#12211c]">{websiteVisits}</strong>{" "}
                          visits
                        </span>
                      )}
                      {domainRating !== undefined && (
                        <span>
                          DR <strong className="text-[#12211c]">{domainRating}</strong>
                        </span>
                      )}
                      {domainAuthority !== undefined && (
                        <span>
                          DA <strong className="text-[#12211c]">{domainAuthority}</strong>
                        </span>
                      )}
                    </div>
                  )}
                  <div className="mt-4 flex items-center justify-between border-t border-[#edf0ee] pt-3.5">
                    <strong className="text-[17px] font-bold text-[#12211c]">
                      {money(price, currency)}
                    </strong>
                    <span className="rounded-lg border border-[#d5e0da] px-3.5 py-2 text-[11px] font-bold text-[#203d33]">
                      View site
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
          {step === 1 ? (
            <Link
              href={servicesUrl}
              className={`inline-flex min-h-10 items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-xs font-bold text-[#203d33] hover:bg-[#f3f8f5] ${focusRing}`}
            >
              Cancel
            </Link>
          ) : step < 4 ? (
            <button
              type="button"
              onClick={() => {
                setStepError("");
                setStep((current) => Math.max(1, current - 1) as WizardStep);
              }}
              className={`inline-flex min-h-10 items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-xs font-bold text-[#203d33] hover:bg-[#f3f8f5] ${focusRing}`}
            >
              Back
            </button>
          ) : null}

          {step < 4 ? (
            <button
              type="button"
              onClick={advance}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-xs font-bold text-white hover:bg-[#0a6149] ${focusRing}`}
            >
              Continue <ArrowRight size={14} />
            </button>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="submit"
                name="publishStatus"
                value="active"
                disabled={pending}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-xs font-bold text-white hover:bg-[#0a6149] disabled:opacity-60 ${focusRing}`}
              >
                {pending && <LoaderCircle className="animate-spin" size={14} />}
                {pending ? (websiteApproved ? "Publishing…" : "Saving…") : publishActionLabel}
              </button>
              <button
                type="submit"
                name="publishStatus"
                value="paused"
                disabled={pending}
                className={`inline-flex min-h-10 items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-5 text-xs font-bold text-[#12211c] hover:bg-[#f3f8f5] disabled:opacity-60 ${focusRing}`}
              >
                Save as paused
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
