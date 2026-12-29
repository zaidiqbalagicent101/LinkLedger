"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import countries from "world-countries";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  UserRound,
  Store,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
} from "lucide-react";
import {
  loginAction,
  registerAdvertiserAction,
  registerPublisherAction,
  type AuthFormState,
} from "@/lib/auth-actions";

type AuthFormProps = {
  mode: "login" | "register";
  role?: "advertiser" | "publisher";
  notice?: string;
};

type AuthAction = (
  state: AuthFormState | undefined,
  formData: FormData,
) => Promise<AuthFormState>;

const countryList = countries
  .filter((country) => country.independent)
  .map((country) => ({ name: country.name.common, code: country.cca2 }))
  .sort((a, b) => a.name.localeCompare(b.name));

function FieldError({ id, message }: { id: string; message?: React.ReactNode }) {
  if (!message) return null;
  return (
    <span id={id} className="mt-1.5 block text-[12px] font-medium text-red-600">
      {message}
    </span>
  );
}

function OrDivider() {
  return (
    <div className="mb-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[#9aa59f]">
      <span className="h-px flex-1 bg-[#edf0ee]" />
      or
      <span className="h-px flex-1 bg-[#edf0ee]" />
    </div>
  );
}

export function AuthForm({ mode, role, notice }: AuthFormProps) {
  const action: AuthAction =
    mode === "login"
      ? loginAction
      : role === "advertiser"
        ? registerAdvertiserAction
        : registerPublisherAction;

  const [state, formAction, pending] = useActionState(action, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const countryRef = useRef<HTMLDivElement>(null);

  const filteredCountries = countryList.filter((country) =>
    country.name.toLowerCase().includes(countrySearch.trim().toLowerCase()),
  );

  const isLogin = mode === "login";
  const isAdvertiser = role === "advertiser";
  const isAdvertiserRegistration = !isLogin && isAdvertiser;
  // Login and advertiser sign-up share the same borderless layout
  const isFlat = isLogin || isAdvertiser || role === "publisher";
  const roleLabel = isAdvertiser ? "Advertiser" : "Publisher";
  const registrationTitle = isAdvertiser
    ? "Create your advertiser account"
    : "Create your publisher account";

  const inputClass = isFlat
    ? "w-full h-[44px] rounded-[10px] border border-[#cfdad5] bg-white px-[14px] text-[14px] text-[#12211c] outline-none transition-all placeholder:text-[#a0aaa5] focus:border-[#0e7a5a] focus:ring-4 focus:ring-[#0e7a5a]/[0.08] aria-[invalid=true]:border-red-400"
    : "w-full min-h-[50px] rounded-xl border border-[#e5eae8] bg-[#fbfcfb] px-4 text-[14px] font-medium text-[#12211c] outline-none transition-all placeholder:font-normal placeholder:text-[#a0aaa5] hover:border-[#cbd8d1] focus:border-[#0e7a5a] focus:bg-white focus:ring-4 focus:ring-[#0e7a5a]/[0.08] aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-100";

  const labelClass = isFlat
    ? "mb-2 block text-[12px] font-bold leading-4 text-[#203d33]"
    : "mb-2 block text-[13px] font-semibold text-[#203d33]";

  useEffect(() => {
    if (!countryOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!countryRef.current?.contains(event.target as Node)) setCountryOpen(false);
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
    <div
      className={`relative w-full overflow-visible ${
        isFlat
          ? "max-w-[480px]"
          : "max-w-[520px] rounded-[28px] border border-[#e5eae8] bg-white shadow-[0_24px_80px_-35px_rgba(18,55,40,0.22)]"
      }`}
    >
      {!isFlat && (
        <div className="h-[5px] w-full rounded-t-[27px] bg-gradient-to-r from-[#0b2e24] via-[#0e7a5a] to-[#56a88a]" />
      )}

      <div className={isFlat ? "p-0" : "p-6 sm:p-8"}>
        {/* Header */}
        <div className={isFlat ? "mb-6" : "mb-7"}>
          {!isFlat && (
            <>
              <Link
                href="/"
                className="group mb-6 inline-flex items-center gap-2 text-[13px] font-semibold text-[#718078] transition-colors hover:text-[#0e7a5a]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e5eae8] bg-[#f8faf9] transition-all group-hover:border-[#b8d5c8] group-hover:bg-[#edf6f1]">
                  <ArrowLeft size={15} />
                </span>
                Back to home
              </Link>

              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eaf4ef] text-[#0e7a5a]">
                  {isLogin ? (
                    <ShieldCheck size={21} strokeWidth={1.8} />
                  ) : isAdvertiser ? (
                    <Store size={21} strokeWidth={1.8} />
                  ) : (
                    <UserRound size={21} strokeWidth={1.8} />
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0e7a5a]">
                    {isLogin ? "Welcome back" : `Join as ${roleLabel}`}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#82918b]">
                    {isLogin ? "Your workspace awaits" : "Get started with LinkLedger"}
                  </p>
                </div>
              </div>
            </>
          )}

          <h2
            className={`font-bold leading-[1.15] text-[#12211c] ${
              isFlat
                ? "text-[32px] tracking-[-0.9px]"
                : "text-[29px] tracking-[-1.1px] sm:text-[32px]"
            }`}
          >
            {isLogin ? "Log in" : registrationTitle}
          </h2>

          {isFlat ? (
            <p className="mt-3 text-[14.5px] text-[#5f6f69]">
              {isLogin ? "New here?" : "Already registered?"}{" "}
              <Link href={isLogin ? "/register/advertiser" : "/login"} className="font-bold text-[#0a6149] hover:underline">
                {isLogin ? "Create an account" : "Log in"}
              </Link>
            </p>
          ) : (
            <p className="mt-3 max-w-[390px] text-[14px] leading-6 text-[#718078]">
              {isLogin
                ? "Enter your account details to continue managing your LinkLedger workspace."
                : isAdvertiser
                  ? "Discover quality websites, connect with publishers, and grow your online presence."
                  : "Showcase your websites, list your services, and connect with advertisers."}
            </p>
          )}
        </div>

        {isFlat && (
          <div className="mb-6">
            <a
              href={isLogin ? "/api/integrations/google/signin" : `/api/integrations/google/signin?role=${role}`}
              className="flex h-[44px] w-full items-center justify-center rounded-[10px] border border-[#cfdad5] bg-white text-[14px] font-bold text-[#203d33] transition-colors hover:bg-[#f3f8f5]"
            >
              Continue with Google
            </a>
            <div className="mt-6 flex items-center gap-3 text-[12.5px] text-[#5f6f69]">
              <span className="h-px flex-1 bg-[#dfe5e2]" />
              or use your email
              <span className="h-px flex-1 bg-[#dfe5e2]" />
            </div>
          </div>
        )}

        {/* Publisher Google account guidance */}
        {!isLogin && !isAdvertiser && (
          <div
            className="mb-6 flex gap-3 rounded-xl border border-[#f1d79a] bg-[#fff9e8] px-4 py-3.5 text-[13px] leading-5 text-[#715d25]"
            role="note"
          >
            <CircleAlert size={18} className="mt-0.5 shrink-0 text-[#9a7310]" />
            <div>
              <p className="font-bold text-[#5f4c18]">Use the right Google account</p>
              <p className="mt-1">
                Please register with the Google account that has verified ownership or access to the websites you manage in Google Search Console.
              </p>
            </div>
          </div>
        )}

        {/* Role indicator */}
        {!isLogin && !isFlat && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-[#dcebe2] bg-[#f3f8f5] px-4 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#0e7a5a] shadow-sm">
              {isAdvertiser ? <Store size={16} /> : <UserRound size={16} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-[#203d33]">{roleLabel} account</p>
              <p className="mt-0.5 text-[11px] text-[#718078]">
                {isAdvertiser
                  ? "Find and purchase publishing services"
                  : "List and manage your publishing services"}
              </p>
            </div>
            <CheckCircle2 size={17} className="shrink-0 text-[#0e7a5a]" />
          </div>
        )}

        {/* Notices */}
        {notice && (
          <div
            className="mb-5 flex gap-3 rounded-xl border border-[#dcebe2] bg-[#f3f8f5] px-4 py-3 text-[13px] leading-5 text-[#28634d]"
            role="status"
          >
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {state?.message && !isLogin && (
          <div
            className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] leading-5 text-red-700"
            role="alert"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 text-[12px] font-bold">
              !
            </span>
            <span>{state.message}</span>
          </div>
        )}

        {/* Form */}
        <form className={isFlat ? "space-y-4" : "space-y-5"} action={formAction}>
          {!isLogin && (
            <div className={isFlat ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 gap-4 sm:grid-cols-2"}>
              <label className="block min-w-0">
                <span className={labelClass}>Full name</span>
                <input
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  required
                  className={inputClass}
                  aria-invalid={Boolean(state?.errors?.fullName)}
                  aria-describedby={state?.errors?.fullName ? "fullName-error" : undefined}
                />
                <FieldError id="fullName-error" message={state?.errors?.fullName} />
              </label>

              {!isFlat && (
                <div className="block min-w-0">
                  <span className={labelClass}>Country</span>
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
                      className={`${inputClass} flex h-[50px] items-center justify-between text-left ${selectedCountry ? "text-[#12211c]" : "font-normal text-[#82918b]"}`}
                    >
                      <span className="truncate">{selectedCountry || "Select your country"}</span>
                      <ChevronDown
                        size={17}
                        strokeWidth={1.8}
                        className={`ml-3 shrink-0 text-[#82918b] transition-transform ${countryOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {countryOpen && (
                      <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-full rounded-xl border border-[#dfe7e2] bg-white p-2 shadow-[0_16px_40px_-12px_rgba(18,55,40,0.28)]">
                        <input
                          type="search"
                          value={countrySearch}
                          onChange={(event) => setCountrySearch(event.target.value)}
                          placeholder="Search country..."
                          autoFocus
                          className="mb-2 h-10 w-full rounded-lg border border-[#e5eae8] bg-[#fbfcfb] px-3 text-[13px] font-medium text-[#12211c] outline-none placeholder:text-[#9aa59f] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                        />
                        <div role="listbox" aria-label="Countries" className="max-h-52 overflow-y-auto overscroll-contain py-1">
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
                                className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-left text-[13px] font-medium transition-colors ${selectedCountry === country.name ? "bg-[#eaf5ef] text-[#0a6149]" : "text-[#203d33] hover:bg-[#f3f8f5]"}`}
                              >
                                <span>{country.name}</span>
                                {selectedCountry === country.name && <CheckCircle2 size={15} />}
                              </button>
                            ))
                          ) : (
                            <p className="px-3 py-3 text-[13px] text-[#82918b]">No countries found</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <FieldError id="country-error" message={state?.errors?.country} />
                </div>
              )}
            </div>
          )}

          <label className="block">
            <span className={labelClass}>{isLogin ? "Email" : isAdvertiser ? "Work email" : "Email address"}</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              required
              className={inputClass}
              aria-invalid={Boolean(state?.errors?.email)}
              aria-describedby={state?.errors?.email ? "email-error" : undefined}
            />
            <FieldError id="email-error" message={state?.errors?.email} />
          </label>

                   {!isLogin && (
            <div className="block min-w-0">
              <span className={labelClass}>Country</span>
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
                  aria-invalid={Boolean(state?.errors?.country)}
                  aria-describedby={state?.errors?.country ? "country-error" : undefined}
                  className={`${inputClass} flex items-center justify-between text-left ${
                    selectedCountry ? "text-[#12211c]" : "font-normal text-[#a0aaa5]"
                  }`}
                >
                  <span className="truncate">
                    {selectedCountry || "Select your country"}
                  </span>
                  <ChevronDown
                    size={17}
                    strokeWidth={1.8}
                    className={`ml-3 shrink-0 text-[#5f6f69] transition-transform ${
                      countryOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {countryOpen && (
                  <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-full rounded-[12px] border border-[#cfdad5] bg-white p-2 shadow-[0_14px_34px_-12px_rgba(18,33,28,0.2)]">
                    <input
                      type="search"
                      value={countrySearch}
                      onChange={(event) => setCountrySearch(event.target.value)}
                      placeholder="Search country..."
                      autoFocus
                      className="mb-1.5 h-[38px] w-full rounded-[8px] border border-[#dfe6e2] bg-[#f8faf9] px-3 text-[13px] text-[#12211c] outline-none placeholder:text-[#9aa59f] focus:border-[#0e7a5a] focus:bg-white focus:ring-2 focus:ring-[#0e7a5a]/10"
                    />
                    <div
                      role="listbox"
                      aria-label="Countries"
                      className="max-h-52 overflow-y-auto overscroll-contain py-0.5"
                    >
                      {filteredCountries.length > 0 ? (
                        filteredCountries.map((country) => {
                          const isSelected = selectedCountry === country.name;
                          return (
                            <button
                              key={country.code}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedCountry(country.name);
                                setCountryOpen(false);
                                setCountrySearch("");
                              }}
                              className={`flex min-h-9 w-full items-center justify-between rounded-[8px] px-3 text-left text-[13px] transition-colors ${
                                isSelected
                                  ? "bg-[#eaf5ef] font-semibold text-[#0a6149]"
                                  : "text-[#203d33] hover:bg-[#f3f8f5]"
                              }`}
                            >
                              <span>{country.name}</span>
                              {isSelected && <CheckCircle2 size={15} className="text-[#0e7a5a]" />}
                            </button>
                          );
                        })
                      ) : (
                        <p className="px-3 py-2.5 text-[13px] text-[#82918b]">
                          No countries found
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <FieldError id="country-error" message={state?.errors?.country} />
            </div>
          )}


          <label className="block">
            <span className={labelClass}>Password</span>
            <span className="relative block">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder={isLogin ? "Enter your password" : "At least 8 characters"}
                required
                className={`${inputClass} pr-12`}
                aria-invalid={Boolean(state?.errors?.password || (isLogin && state?.message))}
                aria-describedby={state?.errors?.password ? "password-error" : isLogin && state?.message ? "login-error" : undefined}
              />
              <button
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#82918b] transition-colors hover:text-[#0e7a5a] focus-visible:outline-2 focus-visible:outline-[#0e7a5a]"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
            <FieldError id="password-error" message={state?.errors?.password} />
            {isLogin && state?.message && (
              <span id="login-error" role="alert" className="mt-2 block text-[13px] leading-4 text-[#b3362b]">
                {state.message}
              </span>
            )}
            {!isLogin && !state?.errors?.password && (
              <span className="mt-2 block text-[12.5px] leading-4 text-[#5f6f69]">
                At least 8 characters, with a letter and a number.
              </span>
            )}
          </label>

          {/* Form options */}
          {isLogin ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              <label className="group flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-[#12211c]">
                <input
                  name="rememberMe"
                  type="checkbox"
                  className="size-[18px] cursor-pointer accent-[#0e7a5a]"
                />
                <span>Keep me logged in</span>
              </label>
              <Link
                href="/forgot-password"
                className="text-[14px] font-bold text-[#0a6149] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          ) : (
            <label
              className={
                isFlat
                  ? "flex cursor-pointer items-center gap-2.5 pt-1"
                  : "flex cursor-pointer items-start gap-3 rounded-xl border border-[#e5eae8] bg-[#fbfcfb] p-3.5 transition-colors hover:border-[#cbd8d1]"
              }
            >
              <input
                name="terms"
                type="checkbox"
                required
                aria-invalid={Boolean(state?.errors?.terms)}
                className={`shrink-0 cursor-pointer accent-[#0e7a5a] ${isFlat ? "size-[18px]" : "mt-0.5 size-4"}`}
              />
              <span className={isFlat ? "text-[13px] font-semibold leading-[18px] text-[#12211c]" : "text-[12px] leading-5 text-[#37536d]"}>
                I agree to the{" "}
                <a href="#terms" className="font-bold hover:underline">
                  terms of service and privacy policy
                </a>
              </span>
              {state?.errors?.terms && (
                <span className="text-[12px] font-medium text-red-600">{state.errors.terms}</span>
              )}
            </label>
          )}

          {/* Submit */}
          <button
            className={
              isFlat
                ? "!mt-8 flex h-[44px] w-full items-center justify-center gap-2.5 rounded-[10px] bg-[#0e7a5a] px-5 text-[14px] font-bold !text-white transition-colors hover:bg-[#0a6149] disabled:cursor-not-allowed disabled:opacity-70"
                : "group relative flex min-h-[52px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-[#0e7a5a] px-5 text-[14px] font-bold !text-white shadow-[0_8px_20px_-8px_rgba(14,122,90,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0a6149] hover:shadow-[0_12px_24px_-8px_rgba(14,122,90,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            }
            type="submit"
            disabled={pending}
          >
            {pending ? (
              <>
                <LoaderCircle className="animate-spin" size={18} />
                <span>Please wait...</span>
              </>
            ) : (
              <>
                <span>{isLogin ? "Log in" : "Create account"}</span>
                {!isFlat && (
                  <ArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                )}
              </>
            )}
          </button>
        </form>

        {!isLogin && !isFlat && (
          <div className="mt-5">
            <OrDivider />
            <a
              href={`/api/integrations/google/signin?role=${role}`}
              className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-xl border border-[#dce4df] bg-white px-5 text-[14px] font-semibold text-[#203d33] transition-colors hover:border-[#aebfb6] hover:bg-[#fbfcfb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]"
            >
              <span aria-hidden="true" className="text-[17px] font-bold text-[#4285f4]">G</span>
              Register with Google
            </a>
            <p className="mt-2 text-center text-[11px] leading-5 text-[#82918b]">
              {isAdvertiser
                ? "Google authorization provides secure account sign-in."
                : "Using the same Google account will help LinkLedger verify and load your Search Console websites."}
            </p>
          </div>
        )}

        {/* Account switch */}
        {!isLogin && (
          <div className={isFlat ? "mt-6 text-center" : "mt-7 border-t border-[#edf0ee] pt-6 text-center"}>
            {!isFlat && (
              <p className="text-[13px] text-[#718078]">
                Already have an account?{" "}
                <Link href="/login" className="font-bold text-[#0e7a5a] hover:underline">Sign in</Link>
              </p>
            )}
            <p className={isFlat ? "text-[14px] text-[#5f6f69]" : "mt-4 text-[12px] text-[#82918b]"}>
              {isAdvertiser ? "Want to sell placements instead?" : "Looking to purchase publishing services?"}{" "}
              <Link
                href={isAdvertiser ? "/register/publisher" : "/register/advertiser"}
                className="font-bold text-[#0a6149] hover:underline"
              >
                {isAdvertiser ? "Sign up as a publisher" : "Join as advertiser"}
              </Link>
            </p>
          </div>
        )}
      </div>

      {/* Bottom decorative detail */}
      {!isFlat && (
        <>
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-[#eaf4ef] opacity-70 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 top-1/2 h-28 w-28 rounded-full bg-[#f0f7f3] opacity-60 blur-3xl" />
        </>
      )}
    </div>
  );7  
}