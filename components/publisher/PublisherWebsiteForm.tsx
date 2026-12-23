
"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Fragment, type ReactNode } from "react";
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
  Search,
  LineChart,
  ChevronLeft,
  ArrowLeft,
  Copy,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import {
  createPublisherWebsiteAction,
  createWebsiteOwnershipChallenge,
  updatePublisherWebsiteAction,
  verifyWebsiteOwnership,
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

type VerificationMethod = "file" | "meta" | "dns";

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

const ownershipMethods: { id: VerificationMethod; label: string; description: string }[] = [
  { id: "file", label: "Upload a file", description: "Easiest if you can reach your site's folders" },
  { id: "meta", label: "Add a meta tag", description: "Easiest on WordPress and most site builders" },
  { id: "dns", label: "Add a DNS record", description: "Use this if you manage the domain" },
];

const inputClass =
  "h-10 w-full rounded-xl border border-[#dce5df] bg-white px-3 text-[13px] font-medium text-[#203d33] placeholder:text-[13px] placeholder:font-normal placeholder:text-[#929f98] transition-all duration-200 hover:border-[#b8d5c8] focus:border-[#0e7a5a] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10";

const textareaClass =
  "w-full min-h-[80px] resize-y rounded-xl border border-[#dce5df] bg-white px-3 py-2.5 text-[13px] font-medium leading-6 text-[#203d33] placeholder:text-[13px] placeholder:font-normal placeholder:text-[#929f98] transition-all duration-200 hover:border-[#b8d5c8] focus:border-[#0e7a5a] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10";

const triggerClass =
  "flex h-12 w-full items-center justify-between rounded-xl border border-[#dce5df] bg-white px-4 text-left text-[15px] font-medium text-[#203d33] transition-all duration-200 hover:border-[#b8d5c8] focus:border-[#0e7a5a] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]";

function propertyHost(value: string) {
  const normalized = value.startsWith("sc-domain:")
    ? value.slice("sc-domain:".length)
    : value;
  try {
    return new URL(normalized.includes("://") ? normalized : `https://${normalized}`)
      .hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return normalized.toLowerCase().replace(/^www\./, "").split("/")[0];
  }
}

function Field({
  label,
  tag,
  error,
  errorId,
  className = "",
  compact = false,
  children,
}: {
  label: string;
  tag: string;
  error?: string;
  errorId?: string;
  className?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  const required = tag.startsWith("Required");

  return (
    <label className={`flex min-w-0 flex-col ${compact ? "gap-1.5" : "gap-2.5"} ${className}`}>
      <span className={`flex flex-wrap items-center gap-2 font-semibold text-[#203d33] ${compact ? "text-[12px]" : "text-[14px]"}`}>
        {label}
        {!compact && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              required
                ? "border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a]"
                : "border border-[#e5eae8] bg-[#f6f8f7] text-[#82918b]"
            }`}
          >
            {tag}
          </span>
        )}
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
  compact = false,
  children,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={compact ? "contents" : "flex w-full min-w-0 flex-col gap-6"}>
      {!compact && (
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
      )}

      <div className={compact ? "contents" : "grid w-full min-w-0 grid-cols-1 gap-5"}>
        {children}
      </div>
    </section>
  );
}

export function PublisherWebsiteForm({
  website,
  compact = false,
  draftKey = "",
  googleConnected = false,
  googleProperties = [],
  bingConnected = false,
}: {
  website?: PublisherWebsiteValues;
  compact?: boolean;
  draftKey?: string;
  googleConnected?: boolean;
  googleProperties?: string[];
  bingConnected?: boolean;
}) {
  const submit = website
    ? updatePublisherWebsiteAction
    : createPublisherWebsiteAction;

  const [state, action, pending] = useActionState<
    PublisherActionState | undefined,
    FormData
  >(submit, undefined);
  const draftStorageKey = draftKey ? `ll:publisher-website-draft:${draftKey}` : "";

  const [step, setStep] = useState<1 | 2>(1);
  const [websiteName, setWebsiteName] = useState(website?.websiteName ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(website?.websiteUrl ?? "");
  const [bingIsConnected, setBingIsConnected] = useState(bingConnected);
  const [showBingKey, setShowBingKey] = useState(false);
  const [bingApiKey, setBingApiKey] = useState("");
  const [bingSaving, setBingSaving] = useState(false);
  const [bingError, setBingError] = useState("");
  const [shareSearchConsole, setShareSearchConsole] = useState(googleConnected);
  const [stepError, setStepError] = useState("");
  const [draftNotice, setDraftNotice] = useState("");
  const [showOwnershipMethods, setShowOwnershipMethods] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<VerificationMethod>("meta");
  const [verificationToken, setVerificationToken] = useState("");
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationChecking, setVerificationChecking] = useState(false);
  const [verificationPassed, setVerificationPassed] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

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

  useEffect(() => {
    if (!compact || website || !draftStorageKey) return;
    try {
      const rawDraft = localStorage.getItem(draftStorageKey);
      if (!rawDraft) return;
      const draft = JSON.parse(rawDraft) as Record<string, unknown>;
      const form = formRef.current;
      if (!form) return;

      let restoredWebsiteName = "";
      let restoredWebsiteUrl = "";
      let restoredCountry = "";
      let restoredNiche = "";
      let restoredShareSearchConsole = false;

      for (const [name, value] of Object.entries(draft)) {
        if (typeof value !== "string") continue;
        if (name === "websiteName") {
          restoredWebsiteName = value;
          continue;
        }
        if (name === "websiteUrl") {
          restoredWebsiteUrl = value;
          continue;
        }
        if (name === "targetAudienceCountry") {
          restoredCountry = value;
          continue;
        }
        if (name === "websiteNiche") {
          restoredNiche = value;
          continue;
        }
        if (name === "shareSearchConsoleDetails") {
          restoredShareSearchConsole = value === "true";
          continue;
        }
        const field = form.elements.namedItem(name);
        if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) {
          field.value = value;
        }
      }
      queueMicrotask(() => {
        setWebsiteName(restoredWebsiteName);
        setWebsiteUrl(restoredWebsiteUrl);
        setSelectedCountry(restoredCountry);
        if (nicheOptions.includes(restoredNiche)) setSelectedNiche(restoredNiche);
        else if (restoredNiche) {
          setSelectedNiche("CUSTOM");
          setCustomNiche(restoredNiche);
        }
        setShareSearchConsole(restoredShareSearchConsole);
        setDraftNotice("Saved draft restored.");
      });
    } catch {
      queueMicrotask(() => setDraftNotice("Could not restore the saved draft."));
    }
  }, [compact, draftStorageKey, website]);

  const filteredCountries = countryList.filter((country) =>
    country.name.toLowerCase().includes(countrySearch.trim().toLowerCase()),
  );
  const googlePropertyMatched = googleProperties.some(
    (property) => propertyHost(property) === propertyHost(websiteUrl),
  );

  const continueToOwnership = () => {
  const form = formRef.current;

  if (!form) return;

  // Validate only visible website detail fields.
  const fields = form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    '[name="websiteName"], [name="websiteUrl"], [name="websiteLanguage"], [name="targetAudienceCountry"], [name="monthlyTraffic"], [name="websiteDescription"]'
  );

  for (const field of fields) {
    if (!field.checkValidity()) {
      field.reportValidity();
      return;
    }
  }

  if (!selectedNiche || (selectedNiche === "CUSTOM" && !customNiche.trim())) {
    setStepError("Choose a valid website niche before continuing.");
    return;
  }

  setStepError("");
  setStep(2);
};

  const connectBing = async () => {
    setBingSaving(true);
    setBingError("");
    try {
      const response = await fetch("/api/integrations/bing/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: bingApiKey }),
      });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message || "Couldn't connect Bing Webmaster Tools.");
      setBingIsConnected(true);
      setShowBingKey(false);
      setBingApiKey("");
    } catch (error) {
      setBingError(error instanceof Error ? error.message : "Couldn't connect Bing Webmaster Tools.");
    } finally {
      setBingSaving(false);
    }
  };

  const openOwnershipMethods = async () => {
    setShowOwnershipMethods(true);
    setVerificationMessage("");
    if (verificationToken) return;

    setVerificationLoading(true);
    try {
      const result = await createWebsiteOwnershipChallenge(websiteUrl);
      if (!result.ok) {
        setVerificationMessage(result.message);
        return;
      }
      setVerificationToken(result.token);
    } catch {
      setVerificationMessage("We couldn't prepare a verification code. Please try again.");
    } finally {
      setVerificationLoading(false);
    }
  };

  const verificationValue = verificationMethod === "file"
    ? verificationToken
    : verificationMethod === "meta"
      ? `<meta name="linkledger-verification" content="${verificationToken}">`
      : verificationToken;

  const copyVerificationValue = async () => {
    try {
      await navigator.clipboard.writeText(verificationValue);
      setCopyMessage("Copied");
    } catch {
      setCopyMessage("Copy unavailable");
    }
  };

  const checkWebsiteOwnership = async () => {
    if (!verificationToken) return;
    setVerificationChecking(true);
    setVerificationMessage("");
    try {
      const result = await verifyWebsiteOwnership({
        websiteUrl,
        token: verificationToken,
        method: verificationMethod,
      });
      setVerificationPassed(result.verified);
      setVerificationMessage(result.message);
    } catch {
      setVerificationMessage("We couldn't check this method right now. Please try again.");
    } finally {
      setVerificationChecking(false);
    }
  };

  const saveDraft = () => {
    const form = formRef.current;
    if (!form || !draftStorageKey) return;
    try {
      const draft: Record<string, string> = {};
      for (const [name, value] of new FormData(form).entries()) {
        if (typeof value === "string") draft[name] = value;
      }
      draft.websiteName = websiteName;
      draft.websiteUrl = websiteUrl;
      draft.websiteNiche = selectedNiche === "CUSTOM" ? customNiche : selectedNiche;
      draft.targetAudienceCountry = selectedCountry;
      draft.shareSearchConsoleDetails = String(shareSearchConsole);
      localStorage.setItem(draftStorageKey, JSON.stringify(draft));
      setDraftNotice("Draft saved in this browser.");
    } catch {
      setDraftNotice("Could not save your draft in this browser.");
    }
  };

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
    <form
  ref={formRef}
  className={
    compact
      ? "grid w-full grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px]"
      : "flex w-full max-w-none flex-col gap-9"
  }
  action={compact && step === 1 ? undefined : action}
  onSubmit={(event) => {
    if (compact && step === 1) {
      event.preventDefault();
      event.stopPropagation();
      continueToOwnership();
    } else if (compact && step === 2 && draftStorageKey) {
      try {
        localStorage.removeItem(draftStorageKey);
      } catch {}
    }
  }}
>
      {website && (
        <input type="hidden" name="websiteId" value={website.id} />
      )}

      {compact && (
        <div className="col-span-full">
          {step === 1 ? (
            <Link
              href="/publisher/websites"
              className="mb-3 inline-flex items-center gap-2 text-[13px] font-medium text-[#52645d] transition-colors hover:text-[#0e7a5a]"
            >
              <ArrowLeft size={15} /> My websites
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (showOwnershipMethods) setShowOwnershipMethods(false);
                else setStep(1);
              }}
              className={`mb-3 inline-flex items-center gap-2 text-[13px] font-medium text-[#52645d] transition-colors hover:text-[#0e7a5a] ${focusRing}`}
            >
              <ArrowLeft size={15} /> {showOwnershipMethods ? "Prove ownership" : "Website details"}
            </button>
          )}
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#12211c]">
            {step === 1
              ? "Add a website"
              : showOwnershipMethods
                ? `Verify ${propertyHost(websiteUrl)}`
                : websiteName || "Website details"}
          </h1>
          {step === 2 && (
            <p className="mt-1 text-sm text-[#52645d]">
              {showOwnershipMethods
                ? "No Search Console? Use one of these instead."
                : "Connect a data source to prove the site is yours and show verified numbers."}
            </p>
          )}
          <ol aria-label="Website submission steps" className="mt-5 flex max-w-[590px] items-center gap-3 overflow-x-auto pb-1 text-xs sm:gap-4">
            {(["Website details", "Prove ownership", "Submit for review"] as const).map((label, index) => {
              const number = index + 1;
              const complete = step === 2 && number === 1;
              const current = number === step;
              return (
                <Fragment key={label}>
                  {index > 0 && <span aria-hidden="true" className={`h-0.5 min-w-5 flex-1 ${step === 2 && index === 1 ? "bg-[#0e7a5a]" : "bg-[#d8e3dd]"}`} />}
                  <li aria-current={current ? "step" : undefined} className={`flex shrink-0 items-center gap-2 ${current || complete ? "font-bold text-[#203d33]" : "text-[#52645d]"}`}>
                    <span className={`grid size-6 place-items-center rounded-full text-[11px] ${current || complete ? "bg-[#0e7a5a] text-white" : "bg-[#e6ece8] font-bold text-[#718078]"}`}>
                      {complete ? <Check size={13} /> : number}
                    </span>
                    {label}
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </div>
      )}

      <div className={compact ? "min-w-0 rounded-2xl border border-[#e0e7e3] bg-white p-4 sm:p-5" : "contents"}>

      {/* Form Error */}
      {state?.message && (
        <div
          className={`col-span-full flex items-start gap-3 rounded-2xl border border-[#f0d2d2] bg-[#fff5f4] p-4 ${compact ? "text-sm" : ""}`}
          role="alert"
        >
          <Info size={19} className="mt-0.5 shrink-0 text-[#b3261e]" />
          <p className="text-[14px] font-semibold leading-6 text-[#9b2c25]">
            {state.message}
          </p>
        </div>
      )}

      {stepError && compact && step === 1 && (
        <p className="mb-4 text-xs font-medium text-[#b3261e]" role="alert">{stepError}</p>
      )}

      {compact && step === 1 && (
        <div className="mb-4 flex flex-col items-start justify-between gap-3 rounded-xl bg-[#e7f0ff] px-4 py-3 text-[#274b78] sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Info size={17} className="mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-bold">Already in Google Search Console?</p>
              <p className="mt-0.5 text-xs leading-5">Connect your account to share verified traffic data with advertisers.</p>
            </div>
          </div>
          <Link
            href={googleConnected ? "/publisher/search-console" : "/api/integrations/google/connect"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-[#d5dfeb] bg-white px-3.5 text-xs font-bold text-[#203d33] transition-colors hover:bg-[#f7faff]"
          >
            {googleConnected ? "Review properties" : "Connect Google"}
          </Link>
        </div>
      )}

      <div className={compact ? (step === 1 ? "grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" : "hidden") : "contents"}>

      {/* Website Basics */}
      <Section
        title="Website basics"
        description="How advertisers will recognise and access your publication."
        icon={<Globe2 size={20} />}
        compact={compact}
      >
        <div className={compact ? "contents" : "grid w-full gap-5 md:grid-cols-2"}>
          <Field
            label="Website name"
            tag="Required"
            error={state?.errors?.websiteName}
            compact={compact}
            className={compact ? "lg:order-1" : ""}
          >
            <input
              className={inputClass}
              name="websiteName"
              value={websiteName}
              onChange={(event) => setWebsiteName(event.target.value)}
              placeholder="e.g. Tech Insider"
              required
              maxLength={191}
            />
          </Field>

          <Field
            label="Website URL"
            tag="Required"
            error={state?.errors?.websiteUrl}
            compact={compact}
            className={compact ? "lg:order-2" : ""}
          >
            <input
              className={inputClass}
              name="websiteUrl"
              type="url"
              value={websiteUrl}
              onChange={(event) => setWebsiteUrl(event.target.value)}
              placeholder="https://example.com"
              required
            />
          </Field>
        </div>
      </Section>

      <div className={compact ? "hidden" : "h-px w-full bg-[#edf0ee]"} />

      {/* Audience */}
      <Section
        title="Audience & niche"
        description="Tell advertisers what your website covers and who reads it."
        icon={<Users size={20} />}
        compact={compact}
      >
        <div className={compact ? "contents" : "grid w-full gap-5 md:grid-cols-2 xl:grid-cols-3"}>
          {/* Niche */}
          <Field
            label="Website niche"
            tag="Required"
            error={state?.errors?.websiteNiche}
            errorId="website-niche-error"
            compact={compact}
            className={compact ? "lg:order-3" : ""}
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
            label="Website language"
            tag="Required"
            error={state?.errors?.websiteLanguage}
            compact={compact}
            className={compact ? "lg:order-4" : ""}
          >
            <select
              className={inputClass}
              name="websiteLanguage"
              defaultValue={website?.websiteLanguage ?? ""}
              required
            >
              <option value="" disabled>
                Select website language
              </option>
              {[
                "English",
                "Hindi",
                "Spanish",
                "French",
                "German",
                "Arabic",
                "Portuguese",
                "Russian",
                "Chinese",
                "Japanese",
                "Korean",
                "Italian",
                "Dutch",
                "Turkish",
                "Bengali",
                "Urdu",
                "Indonesian",
                "Vietnamese",
                "Thai",
                "Polish",
                "Other",
              ].map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>
          </Field>


          {/* Target audience country */}
          <Field
            label="Target audience country"
            tag="Required"
            error={state?.errors?.targetAudienceCountry}
            errorId="target-audience-country-error"
            compact={compact}
            className={compact ? "lg:order-5" : ""}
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
                <div className="relative">
                <input
                  className={`${inputClass} pr-12`}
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
                  className="absolute right-0 top-0 grid size-10 place-items-center rounded-xl text-[#5f6f69] transition-colors hover:bg-[#f3f8f5] focus:outline-none focus:ring-4 focus:ring-[#0e7a5a]/10"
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

          <Field
            label="Monthly traffic"
            tag="Required"
            error={state?.errors?.monthlyTraffic}
            compact={compact}
            className={compact ? "lg:order-6 lg:col-span-2" : ""}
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
        </div>
      </Section>

      <div className={compact ? "hidden" : "h-px w-full bg-[#edf0ee]"} />

      {/* About Website */}
      <Section
        title="About your website"
        description="Give advertisers a clear picture of your publication and brand."
        icon={<FileText size={20} />}
        compact={compact}
      >
        <Field
          label="Website description"
          tag="Required"
          error={state?.errors?.websiteDescription}
          compact={compact}
          className={compact ? "lg:order-7 lg:col-span-4" : ""}
        >
          <textarea
            className={textareaClass}
            name="websiteDescription"
            defaultValue={website?.websiteDescription ?? ""}
            placeholder="Describe your website, its content, audience, and the type of publishing opportunities you offer..."
            rows={compact ? 3 : 5}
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
          compact={compact}
          className={compact ? "hidden" : ""}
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

      <div className={compact ? "hidden" : "h-px w-full bg-[#edf0ee]"} />

      {/* Authority Metrics */}
      <Section
        title="Authority metrics"
        description="Share your domain authority figures with potential advertisers."
        icon={<ChartNoAxesCombined size={20} />}
        compact={compact}
      >
        <div className={compact ? "contents" : "grid w-full gap-5 md:grid-cols-2"}>
          <Field
            label="Domain Rating (DR)"
            tag="Optional"
            error={state?.errors?.domainRating}
            compact={compact}
            className={compact ? "lg:order-8 lg:col-span-2" : ""}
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
            compact={compact}
            className={compact ? "lg:order-9 lg:col-span-2" : ""}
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

        <div className={compact ? "hidden" : "flex items-start gap-3 rounded-2xl border border-[#dcebe2] bg-[#f3f8f5] p-4"}>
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

      </div>

      {compact && step === 2 && !showOwnershipMethods && (
        <section className="space-y-4" aria-labelledby="data-sources-heading">
          <h2 id="data-sources-heading" className="text-sm font-bold text-[#12211c]">Data sources</h2>

          <div className="flex items-center gap-3 rounded-xl border border-[#e0e7e3] p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f0f7f3] text-[#0e7a5a]"><Search size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#203d33]">Google Search Console</p>
              <p className="mt-0.5 text-xs leading-5 text-[#718078]">Shares clicks, impressions and top queries. Read-only.</p>
            </div>
            {googleConnected ? (
              <span className="shrink-0 rounded-full bg-[#e3f1ea] px-2.5 py-1 text-[11px] font-bold text-[#0a6149]">
                {googlePropertyMatched ? "Property verified" : "Connected"}
              </span>
            ) : (
              <Link
                href="/api/integrations/google/connect"
                target="_blank"
                rel="noreferrer"
                className={`inline-flex min-h-10 shrink-0 items-center rounded-xl border border-[#d5e0da] px-3 text-xs font-bold text-[#203d33] hover:bg-[#f3f8f5] ${focusRing}`}
              >
                Connect
              </Link>
            )}
          </div>

          {googleConnected && !googlePropertyMatched && (
            <Link
              href="/publisher/search-console"
              target="_blank"
              rel="noreferrer"
              className={`inline-flex text-xs font-semibold text-[#0e7a5a] hover:underline ${focusRing}`}
            >
              Review connected properties
            </Link>
          )}

          <div className="flex items-center gap-3 rounded-xl border border-[#e0e7e3] p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f0f7f3] text-[#0e7a5a]"><LineChart size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#203d33]">Bing Webmaster Tools</p>
              <p className="mt-0.5 text-xs leading-5 text-[#718078]">Adds Bing search data. Uses your API key.</p>
            </div>
            {bingIsConnected ? (
              <span className="shrink-0 rounded-full bg-[#e3f1ea] px-2.5 py-1 text-[11px] font-bold text-[#0a6149]">Connected</span>
            ) : (
              <button
                type="button"
                onClick={() => setShowBingKey((shown) => !shown)}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-xl border border-[#d5e0da] px-3 text-xs font-bold text-[#203d33] hover:bg-[#f3f8f5] ${focusRing}`}
              >
                {showBingKey ? "Cancel" : "Connect"}
              </button>
            )}
          </div>

          {showBingKey && !bingIsConnected && (
            <div className="rounded-xl bg-[#f7f9f8] p-3">
              <label htmlFor="bing-webmaster-api-key" className="text-xs font-semibold text-[#52645d]">Bing Webmaster API key</label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="bing-webmaster-api-key"
                  type="password"
                  autoComplete="off"
                  value={bingApiKey}
                  onChange={(event) => setBingApiKey(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      connectBing();
                    }
                  }}
                  className={`${inputClass} sm:flex-1`}
                  placeholder="Paste your API key"
                />
                <button
                  type="button"
                  onClick={connectBing}
                  disabled={!bingApiKey.trim() || bingSaving}
                  className={`inline-flex min-h-10 items-center justify-center rounded-xl bg-[#0e7a5a] px-4 text-xs font-bold text-white hover:bg-[#0a6149] disabled:opacity-50 ${focusRing}`}
                >
                  {bingSaving ? "Connecting…" : "Save key"}
                </button>
              </div>
              {bingError && <p className="mt-2 text-xs text-[#b3261e]" role="alert">{bingError}</p>}
            </div>
          )}

          <label className="flex items-start gap-2.5 pt-1">
            <input
              type="checkbox"
              name="shareSearchConsoleDetails"
              checked={shareSearchConsole}
              disabled={!googleConnected}
              onChange={(event) => setShareSearchConsole(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[#0e7a5a]"
            />
            <span>
              <span className="block text-xs font-semibold text-[#203d33]">Show Search Console charts to advertisers</span>
              <span className="mt-0.5 block text-xs leading-5 text-[#718078]">They see totals and trends. They never get access to your Google account.</span>
            </span>
          </label>
        </section>
      )}

      {compact && step === 2 && showOwnershipMethods && (
        <section className="space-y-4" aria-labelledby="ownership-methods-heading">
          <div className="rounded-xl border border-[#e0e7e3] p-4 sm:p-5">
            <h2 id="ownership-methods-heading" className="text-sm font-bold text-[#12211c]">Prove you control the site</h2>
            <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Ownership verification method">
              {ownershipMethods.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  role="tab"
                  aria-selected={verificationMethod === method.id}
                  onClick={() => {
                    setVerificationMethod(method.id);
                    setVerificationPassed(false);
                    setVerificationMessage("");
                    setCopyMessage("");
                  }}
                  className={`min-h-10 rounded-xl border px-3.5 text-xs font-bold transition-colors ${focusRing} ${
                    verificationMethod === method.id
                      ? "border-[#0e7a5a] bg-[#082f26] text-white"
                      : "border-[#d5e0da] bg-white text-[#203d33] hover:bg-[#f3f8f5]"
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>

            <p className="mt-4 text-xs leading-5 text-[#52645d]">
              {verificationLoading
                ? "Preparing your secure verification code…"
                : verificationMethod === "file"
                  ? "Upload this file to your website's public root, then select Check now."
                  : verificationMethod === "meta"
                    ? "Paste this tag inside the <head> of your home page, then select Check now."
                    : "Add a TXT record to your domain's DNS, then select Check now."}
            </p>

            <div className="mt-3 overflow-x-auto rounded-xl border border-[#dce5df] bg-[#f3f7f4] p-3 font-mono text-xs leading-5 text-[#203d33]" aria-live="polite">
              {verificationLoading ? (
                <span className="text-[#718078]">Generating code…</span>
              ) : verificationToken ? (
                verificationMethod === "file" ? (
                  <span className="whitespace-pre-wrap">{`/.well-known/linkledger-verification.txt\n${verificationToken}`}</span>
                ) : verificationMethod === "meta" ? (
                  <code>{verificationValue}</code>
                ) : (
                  <span className="whitespace-pre-wrap">{`Name: _linkledger-verification\nType: TXT\nValue: ${verificationToken}`}</span>
                )
              ) : (
                <span className="text-[#b3261e]">{verificationMessage || "Could not generate the verification code."}</span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyVerificationValue}
                disabled={!verificationToken || verificationLoading}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d5e0da] bg-white px-3.5 text-xs font-bold text-[#203d33] hover:bg-[#f3f8f5] disabled:opacity-50 ${focusRing}`}
              >
                <Copy size={14} /> {copyMessage || (verificationMethod === "meta" ? "Copy tag" : verificationMethod === "dns" ? "Copy value" : "Copy file contents")}
              </button>
              <button
                type="button"
                onClick={checkWebsiteOwnership}
                disabled={!verificationToken || verificationLoading || verificationChecking}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-xs font-bold text-white hover:bg-[#0a6149] disabled:opacity-60 ${focusRing}`}
              >
                {verificationChecking ? <LoaderCircle size={14} className="animate-spin" /> : verificationPassed ? <CheckCircle2 size={14} /> : <RefreshCw size={14} />}
                {verificationChecking ? "Checking…" : verificationPassed ? "Verified" : "Check now"}
              </button>
            </div>
            {verificationMessage && verificationToken && (
              <p className={`mt-3 text-xs leading-5 ${verificationPassed ? "text-[#0a6149]" : "text-[#b3261e]"}`} role="status">
                {verificationMessage}
              </p>
            )}
          </div>
          <p className="rounded-xl border border-[#e0e7e3] bg-white p-4 text-xs leading-5 text-[#718078]">
            You can close this page. Your tag stays the same, and you can check again at any time.
          </p>
        </section>
      )}

      {/* Submit */}
      <div className={compact ? "col-span-full order-11 border-t border-[#edf0ee] pt-4" : "border-t border-[#edf0ee] pt-6"}>
          {compact ? (
            <div className="flex flex-wrap items-center gap-3">
  {step === 1 ? (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-xs leading-5 text-[#718078]">
          Your website will be reviewed before going live.
        </p>
        {draftNotice && (
          <p className="mt-1 text-xs text-[#0a6149]" role="status">
            {draftNotice}
          </p>
        )}
      </div>

      { !website && (
        <button
          type="button"
          onClick={saveDraft}
          className={`inline-flex min-h-10 items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-xs font-bold text-[#203d33] transition-colors hover:bg-[#f3f8f5] ${focusRing}`}
        >
          Save draft
        </button>
      )}

      <button
        type="button"
        onClick={continueToOwnership}
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white transition-colors hover:bg-[#0a6149] disabled:opacity-70"
      >
        Continue
        <ArrowRight size={15} />
      </button>
    </>
  ) : (
    <>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white transition-colors hover:bg-[#0a6149] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending && <LoaderCircle size={16} className="animate-spin" />}
        {pending ? "Submitting…" : "Submit for review"}
        {!pending && <ArrowRight size={15} />}
      </button>

      <button
        type="button"
        onClick={() => {
          if (showOwnershipMethods) {
            setShowOwnershipMethods(false);
          } else {
            void openOwnershipMethods();
          }
        }}
        className={`inline-flex min-h-11 items-center justify-center px-4 text-sm font-bold text-[#0e7a5a] transition-colors hover:text-[#0a6149] hover:underline ${focusRing}`}
      >
        {showOwnershipMethods ? "Back to data sources" : "Verify another way"}
      </button>
    </>
  )}
</div>
          ) : (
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
        )}
      </div>
      </div>

      {compact && step === 2 && showOwnershipMethods && (
        <aside className="rounded-2xl border border-[#e0e7e3] bg-white p-5" aria-labelledby="verification-choice-heading">
          <h2 id="verification-choice-heading" className="text-sm font-bold text-[#12211c]">Which one should I use?</h2>
          <ol className="mt-3 space-y-3">
            {ownershipMethods.map((method, index) => (
              <li key={method.id} className="relative">
                {index < ownershipMethods.length - 1 && <span aria-hidden="true" className="absolute left-[9px] top-5 h-8 w-px bg-[#d8e3dd]" />}
                <button
                  type="button"
                  aria-pressed={verificationMethod === method.id}
                  onClick={() => {
                    setVerificationMethod(method.id);
                    setVerificationPassed(false);
                    setVerificationMessage("");
                    setCopyMessage("");
                  }}
                  className={`relative flex w-full items-start gap-3 text-left ${focusRing}`}
                >
                  <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 bg-white ${verificationMethod === method.id ? "border-[#0e7a5a]" : "border-[#d5e0da]"}`}>
                    {verificationMethod === method.id && <span className="size-2.5 rounded-full bg-[#0e7a5a]" />}
                  </span>
                  <span>
                    <span className={`block text-xs font-bold ${verificationMethod === method.id ? "text-[#203d33]" : "text-[#52645d]"}`}>{method.label}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-[#718078]">{method.description}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </aside>
      )}

      {compact && (
        <aside className="rounded-2xl border border-[#e0e7e3] bg-white p-5" aria-labelledby="website-side-panel-heading">
          {step === 2 && showOwnershipMethods ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 id="website-side-panel-heading" className="text-sm font-bold text-[#12211c]">Verified numbers</h2>
                {verificationPassed && (
                  <span className="rounded-full bg-[#e3f1ea] px-2.5 py-1 text-[10px] font-bold text-[#0a6149]">Verified</span>
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-[#718078]">
                These methods prove ownership only. Your traffic will show as “Publisher reported” until you connect Search Console.
              </p>
              <Link
                href="/api/integrations/google/connect"
                target="_blank"
                rel="noreferrer"
                className={`mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[#d5e0da] px-3 text-xs font-bold text-[#203d33] hover:bg-[#f3f8f5] ${focusRing}`}
              >
                Connect Search Console
              </Link>
            </>
          ) : step === 1 ? (
            <>
              <h2 id="website-side-panel-heading" className="text-sm font-bold text-[#12211c]">What we check</h2>
              <ul className="mt-3 space-y-4">
                {[
                  ["Live for at least 3 months", "With regular new articles"],
                  ["Original content", "No scraped or auto-generated pages"],
                  ["Honest numbers", "Traffic should match your analytics"],
                ].map(([title, detail]) => (
                  <li key={title} className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0e7a5a] text-white"><Check size={12} /></span>
                    <span><span className="block text-xs font-bold text-[#203d33]">{title}</span><span className="mt-0.5 block text-xs leading-5 text-[#718078]">{detail}</span></span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 id="website-side-panel-heading" className="text-sm font-bold text-[#12211c]">Verified numbers</h2>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${googlePropertyMatched ? "bg-[#e3f1ea] text-[#0a6149]" : "bg-[#eef3f0] text-[#52645d]"}`}>
                  {googlePropertyMatched ? "Property verified" : "Not yet verified"}
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-4">
                {[["Clicks", "—"], ["Impressions", "—"], ["Click rate", "—"], ["Average position", "—"]].map(([label, value]) => (
                  <div key={label}><dt className="text-[11px] text-[#718078]">{label}</dt><dd className="mt-0.5 text-sm font-semibold tabular-nums text-[#203d33]">{value}</dd></div>
                ))}
              </dl>
              <p className="mt-4 text-xs leading-5 text-[#718078]">
                {googlePropertyMatched
                  ? "This domain is in your Search Console account. Metrics appear after the first sync."
                  : googleConnected
                    ? "Select a matching Search Console property to verify ownership."
                    : "Connect a data source to verify ownership. Metrics appear after the first sync."}
              </p>
            </>
          )}
        </aside>
      )}
    </form>
  );
}
