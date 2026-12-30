
"use client";

import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";
import countries from "world-countries";
import {
  ArrowRight,
  LoaderCircle,
  ChevronDown,
  CheckCircle2,
  Upload,
} from "lucide-react";

import {
  savePublisherProfileAction,
  type PublisherActionState,
} from "@/lib/publisher-actions";

export type PublisherProfileValues = {
  publisherName: string;
  businessName: string | null;
  country: string;
  contactNumber: string | null;
  description: string;
  profileImage: string | null;
};

const inputClass =
  "mt-2 w-full min-h-[48px] rounded-xl border border-[#dce5df] bg-white px-4 py-3 text-base font-medium text-[#12211c] placeholder:text-[#9aa69f] outline-none transition focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";

const labelClass =
  "block text-[15px] font-semibold text-[#203d33]";

const helperClass =
  "ml-2 text-[13px] font-normal text-[#82918b]";

const countryList = countries
  .filter((country) => country.independent)
  .map((country) => ({
    name: country.name.common,
    code: country.cca2,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "P";
}

async function createProfileImageDataUrl(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPG, or WebP image.");
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 2 MB.");
  }

  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This image could not be processed.");

  try {
    for (const size of [256, 192, 160, 128]) {
      const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.82, 0.72, 0.62, 0.52, 0.42]) {
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        if (dataUrl.length <= 60_000) return dataUrl;
      }
    }
  } finally {
    bitmap.close();
  }

  throw new Error("This image could not be compressed enough. Choose another photo.");
}

export function PublisherProfileForm({
  profile,
  layout = "classic",
}: {
  profile: PublisherProfileValues | null;
  layout?: "classic" | "setup";
}) {
  const [state, action, pending] = useActionState<
    PublisherActionState | undefined,
    FormData
  >(savePublisherProfileAction, undefined);

  const [countryOpen, setCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(
    profile?.country ?? "",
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
      if (event.key === "Escape") {
        setCountryOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [countryOpen]);

  const [publisherName, setPublisherName] = useState(profile?.publisherName ?? "");
  const [businessName, setBusinessName] = useState(profile?.businessName ?? "");
  const [contactNumber, setContactNumber] = useState(profile?.contactNumber ?? "");
  const [description, setDescription] = useState(profile?.description ?? "");
  const [profileImage, setProfileImage] = useState(profile?.profileImage ?? "");
  const [profileImageFileName, setProfileImageFileName] = useState("");
  const [profileImageError, setProfileImageError] = useState("");

  const handleProfileImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setProfileImageError("");
    try {
      setProfileImage(await createProfileImageDataUrl(file));
      setProfileImageFileName(file.name);
    } catch (error) {
      setProfileImageError(error instanceof Error ? error.message : "This image could not be processed.");
    }
  };

  const handleProfileImageUrlChange = (value: string) => {
    setProfileImage(value);
    setProfileImageFileName("");
    setProfileImageError("");
  };

  const previewSubtitle = [businessName.trim() || null, selectedCountry || null]
    .filter(Boolean)
    .join(", ");

  if (layout === "setup") {
    const setupInputClass =
      "mt-1.5 w-full min-h-[44px] rounded-xl border border-[#dce5df] bg-white px-3.5 text-sm font-medium text-[#12211c] placeholder:text-[#9aa69f] outline-none transition focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";
    const setupLabelClass = "block text-[13px] font-semibold text-[#203d33]";

    return (
      <form className="workspace-form" action={action}>
        {state?.message && (
          <p
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            role="alert"
          >
            {state.message}
          </p>
        )}

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 rounded-2xl border border-[#e0e7e3] bg-white p-5 sm:p-7">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <label className="block min-w-0">
                <span className={setupLabelClass}>Publisher name</span>
                <input
                  className={setupInputClass}
                  name="publisherName"
                  value={publisherName}
                  onChange={(event) => setPublisherName(event.target.value)}
                  required
                  maxLength={191}
                  placeholder="Your name"
                />
                {state?.errors?.publisherName && (
                  <span className="mt-1 block text-sm text-red-600">
                    {state.errors.publisherName}
                  </span>
                )}
              </label>

              <label className="block min-w-0">
                <span className={setupLabelClass}>
                  Business name <span className="font-normal text-[#82918b]">(optional)</span>
                </span>
                <input
                  className={setupInputClass}
                  name="businessName"
                  value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)}
                  maxLength={191}
                  placeholder="Business or organization"
                />
                {state?.errors?.businessName && (
                  <span className="mt-1 block text-sm text-red-600">
                    {state.errors.businessName}
                  </span>
                )}
              </label>

              <label className="block min-w-0">
                <span className={setupLabelClass}>Country</span>
                <div ref={countryRef} className="relative">
                  <input type="hidden" name="country" value={selectedCountry} />
                  <button
                    type="button"
                    onClick={() => {
                      setCountryOpen((open) => !open);
                      setCountrySearch("");
                    }}
                    aria-haspopup="listbox"
                    aria-expanded={countryOpen}
                    className={`${setupInputClass} flex items-center justify-between text-left ${
                      selectedCountry ? "text-[#12211c]" : "font-normal text-[#82918b]"
                    }`}
                  >
                    <span className="truncate">{selectedCountry || "Select country"}</span>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.8}
                      className={`ml-2 shrink-0 text-[#82918b] transition-transform ${
                        countryOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {countryOpen && (
                    <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-full min-w-[220px] rounded-xl border border-[#dfe7e2] bg-white p-2 shadow-[0_16px_40px_-12px_rgba(18,55,40,0.28)]">
                      <input
                        type="search"
                        value={countrySearch}
                        onChange={(event) => setCountrySearch(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") event.preventDefault();
                        }}
                        placeholder="Search country..."
                        autoFocus
                        className="mb-2 h-10 w-full rounded-lg border border-[#e5eae8] bg-[#fbfcfb] px-3 text-sm font-medium text-[#12211c] outline-none placeholder:text-[#9aa59f] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                      />
                      <div role="listbox" aria-label="Countries" className="max-h-56 overflow-y-auto overscroll-contain py-1">
                        {filteredCountries.length > 0 ? (
                          filteredCountries.map((country) => (
                            <button
                              key={country.code}
                              type="button"
                              role="option"
                              aria-selected={selectedCountry === country.name}
                              onClick={() => {
                                setSelectedCountry(country.name);
                                setCountryOpen(false);
                                setCountrySearch("");
                              }}
                              className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                                selectedCountry === country.name
                                  ? "bg-[#eaf5ef] text-[#0a6149]"
                                  : "text-[#203d33] hover:bg-[#f3f8f5]"
                              }`}
                            >
                              <span>{country.name}</span>
                              {selectedCountry === country.name && (
                                <CheckCircle2 size={15} className="shrink-0" />
                              )}
                            </button>
                          ))
                        ) : (
                          <p className="px-3 py-3 text-sm text-[#82918b]">No countries found</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {state?.errors?.country && (
                  <span className="mt-1 block text-sm text-red-600">{state.errors.country}</span>
                )}
              </label>

              <label className="block min-w-0">
                <span className={setupLabelClass}>
                  Contact number <span className="font-normal text-[#82918b]">(optional)</span>
                </span>
                <input
                  className={setupInputClass}
                  name="contactNumber"
                  type="tel"
                  value={contactNumber}
                  onChange={(event) => setContactNumber(event.target.value)}
                  maxLength={40}
                  placeholder="+1 555 0142"
                />
                <span className="mt-1 block text-[12px] text-[#82918b]">Only our team can see this.</span>
                {state?.errors?.contactNumber && (
                  <span className="mt-1 block text-sm text-red-600">{state.errors.contactNumber}</span>
                )}
              </label>
            </div>

            <label className="mt-5 block">
              <span className={setupLabelClass}>Introduction</span>
              <textarea
                className={`${setupInputClass} min-h-[92px] resize-y py-3 leading-6`}
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
                rows={3}
                maxLength={5000}
                placeholder="Say who you are and what you publish."
              />
              <span className="mt-1.5 block text-[13px] text-[#82918b]">
                Say who you are and what you publish.
              </span>
              {state?.errors?.description && (
                <span className="mt-1 block text-sm text-red-600">{state.errors.description}</span>
              )}
            </label>

            <div className="mt-5 flex min-h-[132px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#c5d9ce] bg-[#f4f9f6] px-4 py-8 text-center transition hover:border-[#0e7a5a]/40">
              <Upload size={22} className="text-[#0e7a5a]" />
              <span className="mt-2 text-sm font-bold text-[#12211c]">Upload a profile picture</span>
              <span className="mt-0.5 text-[12px] text-[#82918b]">PNG, JPG, or WebP, up to 2 MB</span>
              <input
                id="publisher-profile-photo"
                className="peer sr-only"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleProfileImageChange}
              />
              <label
                htmlFor="publisher-profile-photo"
                className="mt-3 inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-sm font-semibold text-[#203d33] transition hover:bg-[#f3f8f5] peer-focus-visible:outline-2 peer-focus-vi  sible:outline-offset-2 peer-focus-visible:outline-[#0e7a5a]"
              >
                Choose file
              </label>
              {profileImageFileName && <span className="mt-2 max-w-full truncate text-xs text-[#52645d]">Selected: {profileImageFileName}</span>}
              <input type="hidden" name="profileImage" value={profileImage} />
              <input
                className="mt-3 w-full max-w-md rounded-xl border border-[#dce5df] bg-white px-3 py-2 text-center text-sm text-[#12211c] outline-none placeholder:text-[#9aa69f] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                type="url"
                value={/^https?:\/\//.test(profileImage) ? profileImage : ""}
                onChange={(event) => handleProfileImageUrlChange(event.target.value)}
                placeholder="Or paste an image URL"
              />
              {(profileImageError || state?.errors?.profileImage) && (
                <span className="mt-1 block text-sm text-red-600">{profileImageError || state?.errors?.profileImage}</span>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#0e7a5a] px-4 text-sm font-bold text-white transition hover:bg-[#09664b] disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
                name="next"
                value="/publisher/websites/add"
                disabled={pending}
              >
                {pending ? <LoaderCircle className="mr-2 animate-spin" size={16} /> : null}
                {pending ? "Saving..." : "Save and add a website"}
              </button>
              <button
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-sm font-bold text-[#203d33] transition hover:bg-[#f3f8f5] disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
                name="next"
                value=""
                disabled={pending}
              >
                Save for later
              </button>
            </div>
          </div>

          <aside className="rounded-2xl border border-[#e0e7e3] bg-white p-5">
            <h3 className="text-[15px] font-bold text-[#12211c]">What advertisers see</h3>
            <div className="mt-4 flex items-start gap-3">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt=""
                  className="size-11 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#dcefe5] text-sm font-bold text-[#0a6149]">
                  {getInitials(publisherName)}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#12211c]">
                  {publisherName.trim() || "Your publisher name"}
                </p>
                <p className="truncate text-[12px] text-[#718078]">
                  {previewSubtitle || "Business and country"}
                </p>
              </div>
            </div>
            <p className="mt-4 text-[13px] leading-6 text-[#52645d]">
              {description.trim() || "Your introduction will appear here."}
            </p>
          </aside>
        </div>
      </form>
    );
  }

  return (
    <form className="workspace-form space-y-6" action={action}>
      {state?.message && (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          role="alert"
        >
          {state.message}
        </p>
      )}

      {/* Publisher Name */}
      <label className="block">
        <span className={labelClass}>
          Publisher name
          <b className="ml-1 text-xs font-semibold text-red-600">
            Required
          </b>
        </span>

        <input
          className={inputClass}
          name="publisherName"
          defaultValue={profile?.publisherName ?? ""}
          required
          maxLength={191}
          placeholder="Enter publisher name"
        />

        {state?.errors?.publisherName && (
          <span className="mt-1 block text-sm text-red-600">
            {state.errors.publisherName}
          </span>
        )}
      </label>

      {/* Business Name */}
      <label className="block">
        <span className={labelClass}>
          Business name
          <small className={helperClass}>Optional</small>
        </span>

        <input
          className={inputClass}
          name="businessName"
          defaultValue={profile?.businessName ?? ""}
          maxLength={191}
          placeholder="Enter business or organization name"
        />

        {state?.errors?.businessName && (
          <span className="mt-1 block text-sm text-red-600">
            {state.errors.businessName}
          </span>
        )}
      </label>

      {/* Country and Contact Number */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

        {/* Searchable Country Dropdown */}
        <label className="block min-w-0">
          <span className={labelClass}>
            Country
            <b className="ml-1 text-xs font-semibold text-red-600">
              Required
            </b>
          </span>

          <div ref={countryRef} className="relative">
            <input
              type="hidden"
              name="country"
              value={selectedCountry}
            />

            <button
              type="button"
              onClick={() => {
                setCountryOpen((open) => !open);
                setCountrySearch("");
              }}
              aria-haspopup="listbox"
              aria-expanded={countryOpen}
              className={`${inputClass} flex items-center justify-between text-left ${
                selectedCountry
                  ? "text-[#12211c]"
                  : "font-normal text-[#82918b]"
              }`}
            >
              <span className="truncate">
                {selectedCountry || "Select your country"}
              </span>

              <ChevronDown
                size={18}
                strokeWidth={1.8}
                className={`ml-3 shrink-0 text-[#82918b] transition-transform ${
                  countryOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {countryOpen && (
              <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-full rounded-xl border border-[#dfe7e2] bg-white p-2 shadow-[0_16px_40px_-12px_rgba(18,55,40,0.28)]">

                {/* Country Search */}
                <input
                  type="search"
                  value={countrySearch}
                  onChange={(event) =>
                    setCountrySearch(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                    }
                  }}
                  placeholder="Search country..."
                  autoFocus
                  className="mb-2 h-11 w-full rounded-lg border border-[#e5eae8] bg-[#fbfcfb] px-3 text-base font-medium text-[#12211c] outline-none placeholder:text-[#9aa59f] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                />

                {/* Country Options */}
                <div
                  role="listbox"
                  aria-label="Countries"
                  className="max-h-56 overflow-y-auto overscroll-contain py-1"
                >
                  {filteredCountries.length > 0 ? (
                    filteredCountries.map((country) => (
                      <button
                        key={country.code}
                        type="button"
                        role="option"
                        aria-selected={
                          selectedCountry === country.name
                        }
                        onClick={() => {
                          setSelectedCountry(country.name);
                          setCountryOpen(false);
                          setCountrySearch("");
                        }}
                        className={`flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-[15px] font-medium transition-colors ${
                          selectedCountry === country.name
                            ? "bg-[#eaf5ef] text-[#0a6149]"
                            : "text-[#203d33] hover:bg-[#f3f8f5]"
                        }`}
                      >
                        <span>{country.name}</span>

                        {selectedCountry === country.name && (
                          <CheckCircle2
                            size={16}
                            className="shrink-0"
                          />
                        )}
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-3 text-sm text-[#82918b]">
                      No countries found
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {state?.errors?.country && (
            <span className="mt-1 block text-sm text-red-600">
              {state.errors.country}
            </span>
          )}
        </label>

        {/* Contact Number */}
        <label className="block">
          <span className={labelClass}>
            Contact number
            <small className={helperClass}>Optional</small>
          </span>

          <input
            className={inputClass}
            name="contactNumber"
            type="tel"
            defaultValue={profile?.contactNumber ?? ""}
            maxLength={40}
            placeholder="Enter contact number"
          />

          {state?.errors?.contactNumber && (
            <span className="mt-1 block text-sm text-red-600">
              {state.errors.contactNumber}
            </span>
          )}
        </label>
      </div>

      {/* Publisher Description */}
      <label className="block">
        <span className={labelClass}>
          Publisher description
          <b className="ml-1 text-xs font-semibold text-red-600">
            Required
          </b>
        </span>

        <textarea
          className={`${inputClass} min-h-[150px] resize-y leading-7`}
          name="description"
          defaultValue={profile?.description ?? ""}
          required
          rows={5}
          maxLength={5000}
          placeholder="Describe your publication, niche, audience and the content you offer..."
        />

        {state?.errors?.description && (
          <span className="mt-1 block text-sm text-red-600">
            {state.errors.description}
          </span>
        )}
      </label>

      {/* Profile Image */}
      <div className="block">
        <span className={labelClass}>
          Profile photo
          <small className={helperClass}>Optional</small>
        </span>

        <input type="hidden" name="profileImage" value={profileImage} />
        <input
          id="publisher-profile-photo"
          className="peer sr-only"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleProfileImageChange}
        />
        <div className="mt-2 flex flex-col items-center">
          <label
            htmlFor="publisher-profile-photo"
            className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#d5e0da] bg-white px-4 text-sm font-semibold text-[#203d33] transition hover:bg-[#f3f8f5] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0e7a5a]"
          >
            Choose file
          </label>
          {profileImageFileName && <p className="mt-1 max-w-full truncate text-center text-xs text-[#52645d]">Selected: {profileImageFileName}</p>}
        </div>
        <input
          className={inputClass}
          type="url"
          value={/^https?:\/\//.test(profileImage) ? profileImage : ""}
          onChange={(event) => handleProfileImageUrlChange(event.target.value)}
          placeholder="https://example.com/image.jpg"
        />

        {(profileImageError || state?.errors?.profileImage) && (
          <span className="mt-1 block text-sm text-red-600">
            {profileImageError || state?.errors?.profileImage}
          </span>
        )}
      </div>

      {/* Form Footer */}
      <div className="flex flex-col gap-4 border-t border-[#edf0ee] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-sm leading-6 text-[#718078]">
          Your profile is only visible to signed-in LinkLedger staff and relevant partners.
        </p>

        <button
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-6 text-[15px] font-semibold text-white transition hover:bg-[#09664b] disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={pending}
        >
          {pending && (
            <LoaderCircle className="animate-spin" size={17} />
          )}

          <span>
            {pending
              ? "Saving..."
              : profile
                ? "Save profile"
                : "Complete profile"}
          </span>

          {!pending && <ArrowRight size={17} />}
        </button>
      </div>
    </form>
  );
}
