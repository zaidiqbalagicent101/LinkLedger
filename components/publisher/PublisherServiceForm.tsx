"use client";

import { useActionState, useState } from "react";
import { AlertCircle, LoaderCircle, Star } from "lucide-react";
import {
  updatePublisherServiceAction,
  type PublisherServiceActionState,
} from "@/lib/publisher-service-actions";
import {
  serviceLinkTypeOptions,
  serviceTypeOptions,
} from "@/components/publisher/service-options";
import { PublisherServiceWizard } from "@/components/publisher/PublisherServiceWizard";

export type PublisherServiceValues = {
  id: string;
  serviceName: string;
  serviceType: (typeof serviceTypeOptions)[number]["value"];
  price: string;
  currency: string;
  deliveryTimeDays: number;
  contentWritingIncluded: boolean;
  linkType: (typeof serviceLinkTypeOptions)[number]["value"];
  maximumLinks: number | null;
  homepageLinkAvailable: boolean;
  description: string;
  publishingGuidelines: string | null;
  additionalConditions: string | null;
  isActive?: boolean;
};

const inputStyles =
  "h-[42px] w-full rounded-[10px] border border-[#d7e0db] bg-white px-3.5 text-[13px] text-[#12211c] outline-none transition-colors placeholder:text-[#98a69f] hover:border-[#b9cbc2] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";

const selectStyles =
  "h-[42px] w-full cursor-pointer appearance-none rounded-[10px] border border-[#d7e0db] bg-white px-3.5 pr-10 text-[13px] text-[#12211c] outline-none transition-colors hover:border-[#b9cbc2] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";

const textareaStyles =
  "min-h-[82px] w-full resize-y rounded-[10px] border border-[#d7e0db] bg-white px-3.5 py-2.5 text-[13px] leading-5 text-[#12211c] outline-none transition-colors placeholder:text-[#98a69f] hover:border-[#b9cbc2] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";

const labelStyles = "mb-2 block text-[12px] font-semibold text-[#12211c]";

function FieldError({ children }: { children: string }) {
  return (
    <span className="mt-1.5 flex items-start gap-1.5 text-[11px] font-medium text-red-600">
      <AlertCircle size={13} className="mt-0.5 shrink-0" />
      {children}
    </span>
  );
}

function SelectField({
  name,
  value,
  onChange,
  options,
  required = true,
}: {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  required?: boolean;
}) {
  return (
    <div className="relative">
      <select
        className={selectStyles}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      >
        {options.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1b2e27]">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </div>
  );
}

function formatMoney(value: string, currency: string) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return `${currency} —`;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(num);
  } catch {
    return `${num.toFixed(2)} ${currency}`;
  }
}

function PublisherServiceEditor({
  websiteId,
  websiteName,
  websiteCategory = "Publisher service",
  websiteVisits,
  domainRating,
  domainAuthority,
  service,
  currencyOptions,
}: {
  websiteId: string;
  websiteName: string;
  websiteCategory?: string;
  websiteVisits?: string;
  domainRating?: string | number;
  domainAuthority?: string | number;
  service: PublisherServiceValues;
  currencyOptions: { value: string; label: string }[];
}) {
  const [state, action, pending] = useActionState<
    PublisherServiceActionState | undefined,
    FormData
  >(updatePublisherServiceAction, undefined);

  const [serviceType, setServiceType] = useState(service.serviceType);
  const [serviceName, setServiceName] = useState(service.serviceName);
  const [description, setDescription] = useState(service.description);
  const [price, setPrice] = useState(service.price);
  const [currency, setCurrency] = useState(service.currency);
  const [deliveryTimeDays, setDeliveryTimeDays] = useState(
    String(service.deliveryTimeDays),
  );
  const [linkType, setLinkType] = useState<string>(service.linkType);
  const [maximumLinks, setMaximumLinks] = useState(
    service.maximumLinks !== null ? String(service.maximumLinks) : "",
  );
  const [contentWritingIncluded, setContentWritingIncluded] = useState(
    service.contentWritingIncluded,
  );
  const [homepageLinkAvailable, setHomepageLinkAvailable] = useState(
    service.homepageLinkAvailable,
  );
  const [publishingGuidelines, setPublishingGuidelines] = useState(
    service.publishingGuidelines ?? "",
  );

  const isBanner = serviceType === "BANNER_ADVERTISEMENT";
  const typeLabel =
    serviceTypeOptions.find((option) => option.value === serviceType)?.label ??
    "Service";

  const linkOptions = serviceLinkTypeOptions.map((option) => ({
    value: option.value,
    label:
      option.label.charAt(0).toUpperCase() + option.label.slice(1).toLowerCase(),
  }));

  const hasStats =
    Boolean(websiteVisits) ||
    domainRating !== undefined ||
    domainAuthority !== undefined;

  return (
    <form action={action}>
      <input type="hidden" name="websiteId" value={websiteId} />
      <input type="hidden" name="serviceId" value={service.id} />
      {service.additionalConditions && (
        <input
          type="hidden"
          name="additionalConditions"
          value={service.additionalConditions}
        />
      )}

      {state?.message && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p className="leading-relaxed">{state.message}</p>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_268px]">
        {/* Left Column */}
        <div className="min-w-0 space-y-5">
          {/* Offer */}
          <section className="rounded-2xl border border-[#dce5df] bg-white p-6">
            <h2 className="text-[15px] font-bold text-[#12211c]">Offer</h2>

            <div className="mt-4 space-y-4">
              <label className="block">
                <span className={labelStyles}>Service type</span>
                <SelectField
                  name="serviceType"
                  value={serviceType}
                  onChange={(nextType) => {
                    const typed = nextType as PublisherServiceValues["serviceType"];
                    setServiceType(typed);
                    if (typed === "BANNER_ADVERTISEMENT") {
                      setLinkType("NOT_APPLICABLE");
                      setMaximumLinks("");
                    } else if (linkType === "NOT_APPLICABLE") {
                      setLinkType("DOFOLLOW");
                      setMaximumLinks("1");
                    }
                  }}
                  options={serviceTypeOptions}
                />
                {state?.errors?.serviceType && (
                  <FieldError>{state.errors.serviceType}</FieldError>
                )}
              </label>

              <label className="block">
                <span className={labelStyles}>Service name</span>
                <input
                  className={inputStyles}
                  name="serviceName"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="Sponsored trail guide"
                />
                {state?.errors?.serviceName && (
                  <FieldError>{state.errors.serviceName}</FieldError>
                )}
              </label>

              <label className="block">
                <span className={labelStyles}>What the advertiser gets</span>
                <textarea
                  className={textareaStyles}
                  name="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  required
                  minLength={10}
                  maxLength={5000}
                  placeholder="A 1,200-word guide to one route, written by our editors around your product. Includes 3 original photos."
                />
                {state?.errors?.description && (
                  <FieldError>{state.errors.description}</FieldError>
                )}
              </label>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block min-w-0">
                  <span className={labelStyles}>Price</span>
                  <input
                    className={inputStyles}
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="240.00"
                    required
                  />
                  {state?.errors?.price && (
                    <FieldError>{state.errors.price}</FieldError>
                  )}
                </label>

                <label className="block min-w-0">
                  <span className={labelStyles}>Currency</span>
                  <SelectField
                    name="currency"
                    value={currency}
                    onChange={setCurrency}
                    options={currencyOptions}
                  />
                  {state?.errors?.currency && (
                    <FieldError>{state.errors.currency}</FieldError>
                  )}
                </label>

                <label className="block min-w-0">
                  <span className={labelStyles}>Delivery time (days)</span>
                  <input
                    className={inputStyles}
                    name="deliveryTimeDays"
                    type="number"
                    min="1"
                    step="1"
                    value={deliveryTimeDays}
                    onChange={(e) => setDeliveryTimeDays(e.target.value)}
                    placeholder="7"
                    required
                  />
                  {state?.errors?.deliveryTimeDays && (
                    <FieldError>{state.errors.deliveryTimeDays}</FieldError>
                  )}
                </label>
              </div>
            </div>
          </section>

          {/* Links and rules */}
          <section className="rounded-2xl border border-[#dce5df] bg-white p-6">
            <h2 className="text-[15px] font-bold text-[#12211c]">
              Links and rules
            </h2>

            {!isBanner ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block min-w-0">
                  <span className={labelStyles}>Link type</span>
                  <SelectField
                    name="linkType"
                    value={linkType}
                    onChange={setLinkType}
                    options={linkOptions}
                  />
                  {state?.errors?.linkType && (
                    <FieldError>{state.errors.linkType}</FieldError>
                  )}
                </label>

                <label className="block min-w-0">
                  <span className={labelStyles}>Maximum links</span>
                  <input
                    className={inputStyles}
                    name="maximumLinks"
                    type="number"
                    min="1"
                    step="1"
                    value={maximumLinks}
                    onChange={(e) => setMaximumLinks(e.target.value)}
                    placeholder="2"
                  />
                  {state?.errors?.maximumLinks && (
                    <FieldError>{state.errors.maximumLinks}</FieldError>
                  )}
                </label>
              </div>
            ) : (
              <input type="hidden" name="linkType" value="NOT_APPLICABLE" />
            )}

            <div className="mt-5 space-y-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-[12px] font-semibold text-[#12211c]">
                <input
                  type="checkbox"
                  name="contentWritingIncluded"
                  checked={contentWritingIncluded}
                  onChange={(e) => setContentWritingIncluded(e.target.checked)}
                  className="size-4 cursor-pointer rounded accent-[#0e7a5a]"
                />
                <span>We write the article</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-[12px] font-semibold text-[#12211c]">
                <input
                  type="checkbox"
                  name="homepageLinkAvailable"
                  checked={homepageLinkAvailable}
                  onChange={(e) => setHomepageLinkAvailable(e.target.checked)}
                  className="size-4 cursor-pointer rounded accent-[#0e7a5a]"
                />
                <span>Homepage link available</span>
              </label>
            </div>

            <label className="mt-5 block">
              <span className={labelStyles}>Publishing guidelines</span>
              <textarea
                className={textareaStyles}
                name="publishingGuidelines"
                value={publishingGuidelines}
                onChange={(e) => setPublishingGuidelines(e.target.value)}
                rows={3}
                maxLength={5000}
                placeholder="No gambling, tobacco or crypto. We label all sponsored content."
              />
              {state?.errors?.publishingGuidelines && (
                <FieldError>{state.errors.publishingGuidelines}</FieldError>
              )}
            </label>
          </section>

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              name="publishStatus"
              value="active"
              disabled={pending}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#0e7a5a] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0a6149] disabled:opacity-60"
            >
              {pending && <LoaderCircle className="animate-spin" size={15} />}
              <span>{pending ? "Saving..." : "Save service"}</span>
            </button>

            <button
              type="submit"
              name="publishStatus"
              value="paused"
              disabled={pending}
              className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#d5e0da] bg-white px-4 text-[13px] font-semibold text-[#12211c] transition-colors hover:bg-[#eef5f1] disabled:opacity-60"
            >
              Save as paused
            </button>
          </div>
        </div>

        {/* Right Column: Marketplace preview */}
        <aside className="min-w-0">
          <h2 className="text-[13px] font-bold text-[#12211c]">
            Marketplace preview
          </h2>
          <p className="mt-1 text-[11px] text-[#6b7c75]">
            This is what advertisers see in search results.
          </p>

          <div className="mt-3 overflow-hidden rounded-2xl border border-[#dce5df] bg-white">
            <div className="bg-[#cee3d7] px-4 py-3.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-medium text-[#2c5e4b]">
                  {websiteCategory}
                </p>
                <Star size={16} className="shrink-0 text-[#174c3b]" />
              </div>
              <p className="mt-3 text-[18px] font-bold tracking-tight text-[#174c3b]">
                {websiteName}
              </p>
            </div>

            <div className="p-4">
              <p className="text-[14px] font-bold text-[#12211c]">
                {serviceName || typeLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-[#788881]">
                {typeLabel}, {deliveryTimeDays || "—"} days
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
                      DA{" "}
                      <strong className="text-[#12211c]">
                        {domainAuthority}
                      </strong>
                    </span>
                  )}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-[#edf0ee] pt-3.5">
                <strong className="text-[16px] font-bold text-[#12211c] tabular-nums">
                  {formatMoney(price, currency)}
                </strong>
                <span className="rounded-lg border border-[#d5e0da] px-3.5 py-1.5 text-[11px] font-semibold text-[#12211c]">
                  View site
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

export function PublisherServiceForm({
  websiteId,
  websiteName = "",
  websiteApprovalStatus = "APPROVED",
  websiteCategory,
  websiteVisits,
  domainRating,
  domainAuthority,
  service,
  currencyOptions,
}: {
  websiteId: string;
  websiteName?: string;
  websiteApprovalStatus?: "PENDING" | "APPROVED" | "REJECTED";
  websiteCategory?: string;
  websiteVisits?: string;
  domainRating?: string | number;
  domainAuthority?: string | number;
  service?: PublisherServiceValues;
  currencyOptions: { value: string; label: string }[];
}) {
  if (!service) {
    return (
      <PublisherServiceWizard
        websiteId={websiteId}
        websiteName={websiteName}
        websiteApprovalStatus={websiteApprovalStatus}
        currencyOptions={currencyOptions}
      />
    );
  }

  return (
    <PublisherServiceEditor
      websiteId={websiteId}
      websiteName={websiteName || "Publisher website"}
      websiteCategory={websiteCategory}
      websiteVisits={websiteVisits}
      domainRating={domainRating}
      domainAuthority={domainAuthority}
      service={service}
      currencyOptions={currencyOptions}
    />
  );
}
