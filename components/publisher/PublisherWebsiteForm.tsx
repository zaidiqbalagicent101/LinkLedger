
"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import countries from "world-countries";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Info,
  LoaderCircle,
  Globe2,
  Users,
  FileText,
  ChartNoAxesCombined,
  ShieldCheck,
  Link2,
} from "lucide-react";
import {
  createPublisherWebsiteAction,
  updatePublisherWebsiteAction,
  type PublisherActionState,
} from "@/lib/publisher-actions";

export type PublisherWebsiteValues = {
  id: string;
  websiteName: string;
  websiteUrl: string;
  websiteNiche: string;
  monthlyTraffic: number;
  websiteLanguage: string;
  targetAudienceCountry: string;
  websiteDescription: string;
  websiteLogo: string | null;
  domainRating: number | null;
  domainAuthority: number | null;
};

const countryList = countries
  .filter((country) => country.independent)
  .map((country) => ({ name: country.name.common, code: country.cca2 }))
  .sort((a, b) => a.name.localeCompare(b.name));

const nicheOptions = [
  "Technology",
  "Business & Finance",
  "Health & Fitness",
  "Food & Cooking",
  "Travel",
  "Lifestyle",
  "Fashion & Beauty",
  "Education",
  "Home & Garden",
  "Parenting & Family",
  "Sports",
  "Entertainment",
  "Gaming",
  "News & Politics",
  "Automotive",
];

const inputClass =
  "h-12 w-full rounded-xl border border-[#dce5df] bg-white px-4 text-[15px] font-medium text-[#203d33] placeholder:text-[14px] placeholder:font-normal placeholder:text-[#929f98] transition-all duration-200 hover:border-[#b8d5c8] focus:border-[#0e7a5a] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10";

const textareaClass =
  "w-full min-h-[160px] resize-y rounded-xl border border-[#dce5df] bg-white px-4 py-3 text-[15px] font-medium leading-7 text-[#203d33] placeholder:text-[14px] placeholder:font-normal placeholder:text-[#929f98] transition-all duration-200 hover:border-[#b8d5c8] focus:border-[#0e7a5a] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10";

const triggerClass =
  "flex h-12 w-full items-center justify-between rounded-xl border border-[#dce5df] bg-white px-4 text-left text-[15px] font-medium text-[#203d33] transition-all duration-200 hover:border-[#b8d5c8] focus:border-[#0e7a5a] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10";

function Field({
  label,
  tag,
  error,
  errorId,
  className = "",
  children,
}: {
  label: string;
  tag: string;
  error?: string;
  errorId?: string;
  className?: string;
  children: ReactNode;
}) {
  const required = tag.startsWith("Required");

  return (
    <label className={`flex min-w-0 flex-col gap-2.5 ${className}`}>
      <span className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-[#203d33]">
        {label}
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
            required
              ? "border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a]"
              : "border border-[#e5eae8] bg-[#f6f8f7] text-[#82918b]"
          }`}
        >
          {tag}
        </span>
      </span>

      {children}

      {error && (
        <span
          id={errorId}
          className="flex items-center gap-1.5 text-[13px] font-medium leading-5 text-[#b3261e]"
        >
          <Info size={14} />
          {error}
        </span>
      )}
    </label>
  );
}

function Section({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex w-full min-w-0 flex-col gap-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a]">
          {icon}
        </span>

        <div className="min-w-0">
          <h3 className="text-[19px] font-bold tracking-[-0.3px] text-[#203d33]">
            {title}
          </h3>
          <p className="mt-1 text-[14px] leading-6 text-[#82918b]">
            {description}
          </p>
        </div>
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-5">
        {children}
      </div>
    </section>
  );
}

export function PublisherWebsiteForm({
  website,
}: {
  website?: PublisherWebsiteValues;
}) {
  const submit = website
    ? updatePublisherWebsiteAction
    : createPublisherWebsiteAction;

  const [state, action, pending] = useActionState<
    PublisherActionState | undefined,
    FormData
  >(submit, undefined);

  const savedNiche = website?.websiteNiche ?? "";
  const savedNicheIsPreset = nicheOptions.includes(savedNiche);

  const [selectedNiche, setSelectedNiche] = useState(
    savedNicheIsPreset ? savedNiche : savedNiche ? "CUSTOM" : "",
  );

  const [customNiche, setCustomNiche] = useState(
    savedNicheIsPreset ? "" : savedNiche,
  );

  const [isNicheMenuOpen, setIsNicheMenuOpen] = useState(false);

  const [countryOpen, setCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(
    website?.targetAudienceCountry ?? "",
  );
  const countryRef = useRef<HTMLDivElement>(null);

  const filteredCountries = countryList.filter((country) =>
    country.name.toLowerCase().includes(countrySearch.trim().toLowerCase()),
  );

  useEffect(() => {
    if (!countryOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!countryRef.current?.contains(event.target as Node)) {
        setCountryOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCountryOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [countryOpen]);

  return (
    <form className="flex w-full max-w-none flex-col gap-9" action={action}>
      {website && (
        <input type="hidden" name="websiteId" value={website.id} />
      )}

      {/* Form Error */}
      {state?.message && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-[#f0d2d2] bg-[#fff5f4] p-4"
          role="alert"
        >
          <Info size={19} className="mt-0.5 shrink-0 text-[#b3261e]" />
          <p className="text-[14px] font-semibold leading-6 text-[#9b2c25]">
            {state.message}
          </p>
        </div>
      )}

      {/* Website Basics */}
      <Section
        title="Website basics"
        description="How advertisers will recognise and access your publication."
        icon={<Globe2 size={20} />}
      >
        <div className="grid w-full gap-5 md:grid-cols-2">
          <Field
            label="Website name"
            tag="Required"
            error={state?.errors?.websiteName}
          >
            <input
              className={inputClass}
              name="websiteName"
              defaultValue={website?.websiteName ?? ""}
              placeholder="e.g. Tech Insider"
              required
              maxLength={191}
            />
          </Field>

          <Field
            label="Website URL"
            tag="Required"
            error={state?.errors?.websiteUrl}
          >
            <input
              className={inputClass}
              name="websiteUrl"
              type="url"
              defaultValue={website?.websiteUrl ?? ""}
              placeholder="https://example.com"
              required
            />
          </Field>
        </div>
      </Section>

      <div className="h-px w-full bg-[#edf0ee]" />

      {/* Audience */}
      <Section
        title="Audience & niche"
        description="Tell advertisers what your website covers and who reads it."
        icon={<Users size={20} />}
      >
        <div className="grid w-full gap-5 md:grid-cols-2 xl:grid-cols-3">
          {/* Niche */}
          <Field
            label="Website niche"
            tag="Required"
            error={state?.errors?.websiteNiche}
            errorId="website-niche-error"
          >
            <div
              className="relative"
              onBlur={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null,
                  )
                ) {
                  setIsNicheMenuOpen(false);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setIsNicheMenuOpen(false);
              }}
            >
              {selectedNiche === "CUSTOM" ? (
                <div className="flex gap-2">
                  <input
                    className={inputClass}
                    name="websiteNiche"
                    value={customNiche}
                    onChange={(event) => setCustomNiche(event.target.value)}
                    placeholder="Enter a custom niche"
                    required
                    maxLength={120}
                    aria-invalid={Boolean(state?.errors?.websiteNiche)}
                    aria-describedby={
                      state?.errors?.websiteNiche
                        ? "website-niche-error"
                        : undefined
                    }
                  />

                  <button
                    type="button"
                    aria-label="Choose a different niche"
                    aria-haspopup="listbox"
                    aria-expanded={isNicheMenuOpen}
                    aria-controls="website-niche-options"
                    onClick={() => setIsNicheMenuOpen((open) => !open)}
                    className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#dce5df] bg-white text-[#5f6f69] transition-all hover:border-[#b8d5c8] hover:bg-[#f3f8f5] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10"
                  >
                    <ChevronDown
                      size={17}
                      className={`transition-transform ${
                        isNicheMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={isNicheMenuOpen}
                  aria-controls="website-niche-options"
                  aria-describedby={
                    state?.errors?.websiteNiche
                      ? "website-niche-error"
                      : undefined
                  }
                  onClick={() => setIsNicheMenuOpen((open) => !open)}
                  className={triggerClass}
                >
                  <span
                    className={selectedNiche ? "" : "text-[#a0aaa4]"}
                  >
                    {selectedNiche || "Select a niche"}
                  </span>

                  <ChevronDown
                    size={17}
                    className={`shrink-0 text-[#5f6f69] transition-transform ${
                      isNicheMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}

              {isNicheMenuOpen && (
                <div
                  id="website-niche-options"
                  role="listbox"
                  aria-label="Website niche options"
                  className="absolute left-0 top-full z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-[#e0e7e3] bg-white py-1.5 shadow-[0_18px_40px_-16px_rgba(18,33,28,0.35)]"
                >
                  {nicheOptions.map((niche) => (
                    <button
                      key={niche}
                      type="button"
                      role="option"
                      aria-selected={selectedNiche === niche}
                      onClick={() => {
                        setSelectedNiche(niche);
                        setIsNicheMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-[14px] font-medium text-[#40584e] transition-colors hover:bg-[#f3f8f5] focus:bg-[#f3f8f5] focus:outline-none"
                    >
                      {niche}
                      {selectedNiche === niche && (
                        <Check size={16} className="text-[#0e7a5a]" />
                      )}
                    </button>
                  ))}

                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedNiche === "CUSTOM"}
                    onClick={() => {
                      setSelectedNiche("CUSTOM");
                      setIsNicheMenuOpen(false);
                    }}
                    className="mt-1 flex w-full items-center justify-between border-t border-[#edf0ee] px-4 py-3 text-left text-[14px] font-bold text-[#0e7a5a] transition-colors hover:bg-[#f3f8f5] focus:bg-[#f3f8f5] focus:outline-none"
                  >
                    Custom niche
                    {selectedNiche === "CUSTOM" && <Check size={16} />}
                  </button>
                </div>
              )}
            </div>

            {selectedNiche !== "CUSTOM" && (
              <input
                type="hidden"
                name="websiteNiche"
                value={selectedNiche}
              />
            )}
          </Field>

          <Field
            label="Monthly traffic"
            tag="Required"
            error={state?.errors?.monthlyTraffic}
          >
            <input
              className={inputClass}
              name="monthlyTraffic"
              type="number"
              min="0"
              step="1"
              defaultValue={website?.monthlyTraffic ?? ""}
              placeholder="e.g. 25000"
              required
            />
          </Field>

          <Field
            label="Website language"
            tag="Required"
            error={state?.errors?.websiteLanguage}
          >
            <input
              className={inputClass}
              name="websiteLanguage"
              defaultValue={website?.websiteLanguage ?? ""}
              placeholder="e.g. English"
              required
              maxLength={80}
            />
          </Field>

          {/* Target audience country */}
          <Field
            label="Target audience country"
            tag="Required"
            error={state?.errors?.targetAudienceCountry}
            errorId="target-audience-country-error"
          >
            <div
              className="relative"
              ref={countryRef}
              onBlur={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null,
                  )
                ) {
                  setCountryOpen(false);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setCountryOpen(false);
              }}
            >
              <div className="flex items-center gap-3">
                <input
                  className={inputClass}
                  name="targetAudienceCountry"
                  value={selectedCountry}
                  onChange={(event) => setSelectedCountry(event.target.value)}
                  placeholder="e.g. United States"
                  required
                  maxLength={100}
                  aria-invalid={Boolean(state?.errors?.targetAudienceCountry)}
                  aria-describedby={
                    state?.errors?.targetAudienceCountry
                      ? "target-audience-country-error"
                      : undefined
                  }
                />

                <button
                  type="button"
                  aria-label="Choose a different country"
                  aria-haspopup="listbox"
                  aria-expanded={countryOpen}
                  aria-controls="target-audience-country-options"
                  onClick={() => setCountryOpen((open) => !open)}
                  className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#dce5df] bg-white text-[#5f6f69] transition-all hover:border-[#b8d5c8] hover:bg-[#f3f8f5] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10"
                >
                  <ChevronDown
                    size={17}
                    className={`transition-transform ${
                      countryOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>

              {countryOpen && (
                <div
                  id="target-audience-country-options"
                  role="listbox"
                  aria-label="Target audience country options"
                  className="absolute left-0 top-full z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-[#e0e7e3] bg-white py-1.5 shadow-[0_18px_40px_-16px_rgba(18,33,28,0.35)]"
                >
                  <div className="px-4 py-2.5">
                    <input
                      type="text"
                      value={countrySearch}
                      onChange={(event) => setCountrySearch(event.target.value)}
                      placeholder="Search countries..."
                      className="h-11 w-full rounded-xl border border-[#dce5df] bg-white px-4 text-[14px] font-medium text-[#203d33] placeholder:text-[#929f98] transition-all duration-200 focus:border-[#0e7a5a] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10"
                    />
                  </div>

                  {filteredCountries.length === 0 && (
                    <div className="px-4 py-3 text-center text-[14px] text-[#82918b]">
                      No countries found.
                    </div>
                  )}

                  {filteredCountries.map((country) => (
                    <button
                      key={country.code}
                      type="button"
                      role="option"
                      aria-selected={selectedCountry === country.name}
                      onClick={() => {
                        setSelectedCountry(country.name);
                        setCountryOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-[14px] font-medium text-[#40584e] transition-colors hover:bg-[#f3f8f5] focus:bg-[#f3f8f5] focus:outline-none"
                    >
                      {country.name}
                      {selectedCountry === country.name && (
                        <Check size={16} className="text-[#0e7a5a]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Field>
        </div>
      </Section>

      <div className="h-px w-full bg-[#edf0ee]" />

      {/* About Website */}
      <Section
        title="About your website"
        description="Give advertisers a clear picture of your publication and brand."
        icon={<FileText size={20} />}
      >
        <Field
          label="Website description"
          tag="Required"
          error={state?.errors?.websiteDescription}
        >
          <textarea
            className={textareaClass}
            name="websiteDescription"
            defaultValue={website?.websiteDescription ?? ""}
            placeholder="Describe your website, its content, audience, and the type of publishing opportunities you offer..."
            rows={5}
            required
            maxLength={5000}
          />

          <p className="text-[13px] leading-6 text-[#82918b]">
            Write a clear description to help advertisers understand your
            publication.
          </p>
        </Field>

        <Field
          label="Website logo URL"
          tag="Optional"
          error={state?.errors?.websiteLogo}
        >
          <div className="relative">
            <Link2
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa59f]"
            />
            <input
              className={`${inputClass} pl-10`}
              name="websiteLogo"
              type="url"
              defaultValue={website?.websiteLogo ?? ""}
              placeholder="https://example.com/logo.png"
            />
          </div>
        </Field>
      </Section>

      <div className="h-px w-full bg-[#edf0ee]" />

      {/* Authority Metrics */}
      <Section
        title="Authority metrics"
        description="Share your domain authority figures with potential advertisers."
        icon={<ChartNoAxesCombined size={20} />}
      >
        <div className="grid w-full gap-5 md:grid-cols-2">
          <Field
            label="Domain Rating (DR)"
            tag="Optional"
            error={state?.errors?.domainRating}
          >
            <input
              className={inputClass}
              name="domainRating"
              type="number"
              min="0"
              max="100"
              step="1"
              defaultValue={website?.domainRating ?? ""}
              placeholder="0 – 100"
            />
          </Field>

          <Field
            label="Domain Authority (DA)"
            tag="Optional"
            error={state?.errors?.domainAuthority}
          >
            <input
              className={inputClass}
              name="domainAuthority"
              type="number"
              min="0"
              max="100"
              step="1"
              defaultValue={website?.domainAuthority ?? ""}
              placeholder="0 – 100"
            />
          </Field>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-[#dcebe2] bg-[#f3f8f5] p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0e7a5a]">
            <Info size={18} />
          </span>

          <div>
            <p className="text-[14px] font-bold text-[#28634d]">
              About your website metrics
            </p>
            <p className="mt-1 text-[13px] leading-6 text-[#718078]">
              Traffic, Domain Rating, and Domain Authority are
              publisher-reported and have not been independently verified
              by LinkLedger.
            </p>
          </div>
        </div>
      </Section>

      {/* Submit */}
      <div className="border-t border-[#edf0ee] pt-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          {website ? (
            <p className="text-[13px] leading-6 text-[#82918b]">
              Approval decisions can only be changed by an administrator.
            </p>
          ) : (
            <div className="flex items-center gap-2 text-[13px] text-[#82918b]">
              <ShieldCheck size={17} className="text-[#0e7a5a]" />
              Your website will be reviewed before going live.
            </div>
          )}

          <button
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-7 text-[15px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(14,122,90,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0a6149] hover:shadow-[0_12px_22px_-8px_rgba(14,122,90,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 sm:w-auto"
            type="submit"
            disabled={pending}
          >
            {pending && (
              <LoaderCircle className="animate-spin" size={18} />
            )}

            <span>
              {pending
                ? "Saving..."
                : website
                  ? "Save changes"
                  : "Submit website"}
            </span>

            {!pending && <ArrowRight size={17} />}
          </button>
        </div>
      </div>
    </form>
  );
}
