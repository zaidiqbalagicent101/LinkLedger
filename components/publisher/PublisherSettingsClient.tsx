"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  Check,
  CircleAlert,
  CreditCard,
  Globe2,
  Laptop,
  Landmark,
  LoaderCircle,
  LogOut,
  Mail,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import {
  changePublisherPasswordAction,
  closePublisherAccountAction,
  logoutOtherPublisherSessionsAction,
  type PublisherPasswordState,
} from "@/lib/publisher-settings-actions";
import {
  startStripeOnboardingAction,
  type StripeConnectActionState,
} from "@/lib/stripe-connect-actions";

const tabs = [
  { id: "profile", label: "Profile", href: "/publisher/onboarding", icon: UserRound },
  { id: "security", label: "Security", href: "/publisher/settings", icon: ShieldCheck },
  { id: "verification", label: "Verification", href: "/publisher/settings?tab=verification", icon: ShieldCheck },
];

export function PublisherSettingsClient({
  tab,
  sessions,
  currentSessionId,
  verification,
}: {
  tab: string;
  sessions: Array<{ id: string; createdAt: Date; expiresAt: Date }>;
  currentSessionId?: string;
  verification: {
    email: string;
    websites: { total: number; approved: number; pending: number; rejected: number; needsChanges: number };
    stripeAccount: {
      defaultCurrency: string | null;
      onboardingCompleted: boolean;
      detailsSubmitted: boolean;
      payoutsEnabled: boolean;
      stripeTransfersEnabled: boolean;
      manualPayoutsEnabled: boolean;
    } | null;
    stripeCurrencies: string[];
    stripeConfigurationReady: boolean;
    stripeConfigurationMessage: string;
  };
}) {
  const [passwordState, passwordAction, passwordPending] = useActionState<PublisherPasswordState, FormData>(
    changePublisherPasswordAction,
    {},
  );
  const [stripeState, stripeAction, stripePending] = useActionState<StripeConnectActionState, FormData>(
    startStripeOnboardingAction,
    {},
  );

  const activeTab = tabs.find((item) => item.id === tab)?.id ?? "security";
  const stripeEligible = Boolean(
    verification.stripeAccount?.onboardingCompleted
    && verification.stripeAccount.detailsSubmitted
    && verification.stripeAccount.payoutsEnabled
    && verification.stripeAccount.stripeTransfersEnabled
    && verification.stripeAccount.manualPayoutsEnabled,
  );
  const identityComplete = Boolean(
    verification.stripeAccount?.detailsSubmitted
    && verification.stripeAccount.onboardingCompleted,
  );

  return (
    <main className="min-h-full bg-[#f3f7f4] px-4 py-6 text-[#12211c] sm:px-6 lg:px-8 lg:py-8">
      <div className="w-full">
        <h1 className="text-[26px] font-bold tracking-[-0.7px]">Settings</h1>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-1" aria-label="Settings sections">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                  active
                    ? "border-[#0e7a5a] bg-[#0e7a5a] !text-white"
                    : "border-[#dfe7e2] bg-white text-[#203d33] hover:border-[#b8d9cb]"
                }`}
              >
                <Icon size={16} className="sm:hidden" />
                {item.label}
              </Link>
            );
          })}
        </div>

        {activeTab === "security" && (
          <>
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
                <h2 className="text-lg font-bold">Password</h2>
                <form action={passwordAction} className="mt-5 space-y-4">
                  <label className="block text-[13px] font-bold">
                    Current password
                    <input
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      className="mt-2 h-12 w-full rounded-xl border border-[#cad8d1] px-3.5 text-sm outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                    />
                    {passwordState?.errors?.currentPassword && <span className="mt-1 block text-xs font-normal text-red-600">{passwordState.errors.currentPassword}</span>}
                  </label>
                  <label className="block text-[13px] font-bold">
                    New password
                    <input
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      className="mt-2 h-12 w-full rounded-xl border border-[#cad8d1] px-3.5 text-sm outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                    />
                    {passwordState?.errors?.newPassword && <span className="mt-1 block text-xs font-normal text-red-600">{passwordState.errors.newPassword}</span>}
                  </label>
                  <label className="block text-[13px] font-bold">
                    Confirm new password
                    <input
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      className="mt-2 h-12 w-full rounded-xl border border-[#cad8d1] px-3.5 text-sm outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
                    />
                    {passwordState?.errors?.confirmPassword && <span className="mt-1 block text-xs font-normal text-red-600">{passwordState.errors.confirmPassword}</span>}
                  </label>
                  <p className="text-xs text-[#718078]">At least 8 characters, with a letter and a number.</p>
                  <button disabled={passwordPending} className="mt-1 inline-flex h-11 items-center rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white hover:bg-[#0a6149] disabled:opacity-60">
                    {passwordPending ? "Changing…" : "Change password"}
                  </button>
                  {passwordState?.message && <p className="text-sm text-red-600">{passwordState.message}</p>}
                </form>
              </section>

              <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
                <h2 className="text-lg font-bold">Where you are logged in</h2>
                <div className="mt-4 divide-y divide-[#edf1ef]">
                  {sessions.map((session, index) => {
                    const isCurrent = session.id === currentSessionId;
                    const DeviceIcon = index === 0 ? Laptop : Smartphone;
                    return (
                      <div key={session.id} className="flex items-center gap-3 py-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eff7f3] text-[#0e7a5a]">
                          <DeviceIcon size={18} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold">{isCurrent ? "This device" : "Active session"}</p>
                          <p className="mt-0.5 text-xs text-[#718078]">
                            {isCurrent ? "Current session" : `Active since ${new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(session.createdAt)}`}
                          </p>
                        </div>
                        {isCurrent ? (
                          <span className="rounded-full bg-[#dcf2e7] px-3 py-1 text-xs font-bold text-[#0a6149]">This device</span>
                        ) : (
                          <LogOut size={16} className="text-[#718078]" />
                        )}
                      </div>
                    );
                  })}
                </div>
                <form action={logoutOtherPublisherSessionsAction}>
                  <button className="mt-4 h-11 rounded-xl border border-[#cfdad4] bg-white px-4 text-sm font-bold hover:bg-[#f8fbf9]">
                    Log out of all other devices
                  </button>
                </form>
              </section>
            </div>

            <section className="mt-5 flex flex-col gap-4 rounded-2xl border border-[#dfe7e2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <h2 className="text-lg font-bold">Close account</h2>
                <p className="mt-1 max-w-2xl text-sm text-[#718078]">Closing your account makes it unavailable to sign in. Existing publisher records are preserved.</p>
              </div>
              <form
                action={closePublisherAccountAction}
                onSubmit={(event) => {
                  if (!window.confirm("Close your publisher account? This can only be reversed by support.")) event.preventDefault();
                }}
              >
                <button className="h-11 rounded-xl border border-[#efb7b1] px-5 text-sm font-bold text-[#b23a32] hover:bg-[#fff3f1]">Close account</button>
              </form>
            </section>
          </>
        )}

        {activeTab === "verification" && (
          <section className="mt-6">
            <div className="rounded-2xl border border-[#dfe7e2] bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold">Verification</h2>
              <p className="mt-1 text-sm text-[#718078]">What we have confirmed and what is still missing.</p>

              <div className="mt-5 divide-y divide-[#edf1ef]">
                <div className="flex min-h-[78px] items-center gap-4 py-4 first:pt-0">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eff7f3] text-[#0e7a5a]">
                    <Mail size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Email</p>
                    <p className="mt-0.5 truncate text-xs text-[#718078]">{verification.email}, needed to log in</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#dcf2e7] px-3 py-1 text-xs font-bold text-[#0a6149]">
                    <Check size={12} /> Verified
                  </span>
                </div>

                <div className="flex min-h-[78px] items-center gap-4 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eff7f3] text-[#0e7a5a]">
                    <Globe2 size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Websites</p>
                    <p className="mt-0.5 text-xs text-[#718078]">
                      {verification.websites.approved} of {verification.websites.total} approved
                      {verification.websites.pending > 0 ? ` · ${verification.websites.pending} in review` : ""}
                    </p>
                  </div>
                  {verification.websites.needsChanges > 0 && (
                    <span className="inline-flex shrink-0 rounded-full bg-[#fce7ef] px-3 py-1 text-xs font-bold text-[#b42318]">
                      {verification.websites.needsChanges} needs changes
                    </span>
                  )}
                  <Link
                    href="/publisher/websites"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-[#cfdad4] bg-white px-4 text-sm font-bold text-[#203d33] hover:bg-[#f8fbf9]"
                  >
                    Open
                  </Link>
                </div>

                <div className="flex min-h-[78px] items-center gap-4 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eff7f3] text-[#0e7a5a]">
                    <CreditCard size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Identity</p>
                    <p className="mt-0.5 text-xs text-[#718078]">
                      {identityComplete
                        ? "Identity information submitted to Stripe"
                        : verification.stripeAccount
                          ? "Checked by Stripe, more information may be needed"
                          : "Identity check has not been started"}
                    </p>
                  </div>
                  {identityComplete ? (
                    <span className="inline-flex shrink-0 rounded-full bg-[#dcf2e7] px-3 py-1 text-xs font-bold text-[#0a6149]">
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff0c9] px-3 py-1 text-xs font-bold text-[#945c00]">
                      <CircleAlert size={12} /> More information needed
                    </span>
                  )}

                  {!stripeEligible && (
                    <form action={stripeAction} className="shrink-0">
                      <input
                        type="hidden"
                        name="currency"
                        value={verification.stripeAccount?.defaultCurrency ?? verification.stripeCurrencies[0] ?? ""}
                      />
                      <button
                        type="submit"
                        disabled={stripePending || !verification.stripeConfigurationReady || verification.stripeCurrencies.length === 0}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-sm font-bold text-white hover:bg-[#0a6149] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {stripePending && <LoaderCircle size={15} className="animate-spin" />}
                        {stripePending ? "Opening Stripe..." : "Continue with Stripe"}
                      </button>
                    </form>
                  )}
                </div>

                <div className="flex min-h-[78px] items-center gap-4 py-4 last:pb-0">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eff7f3] text-[#0e7a5a]">
                    <Landmark size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Bank account</p>
                    <p className="mt-0.5 text-xs text-[#718078]">
                      {stripeEligible
                        ? `Connected in ${verification.stripeAccount?.defaultCurrency ?? "your account currency"}`
                        : verification.stripeAccount
                          ? "Stripe account connected, payout setup incomplete"
                          : "No payout bank account connected"}
                    </p>
                  </div>
                  {stripeEligible ? (
                    <span className="inline-flex shrink-0 rounded-full bg-[#dcf2e7] px-3 py-1 text-xs font-bold text-[#0a6149]">
                      Connected
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 rounded-full bg-[#edf1ef] px-3 py-1 text-xs font-bold text-[#52645d]">
                      {verification.stripeAccount ? "Incomplete" : "Not connected"}
                    </span>
                  )}
                  <Link
                    href="/publisher/wallet#stripe-connect"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-[#cfdad4] bg-white px-4 text-sm font-bold text-[#203d33] hover:bg-[#f8fbf9]"
                  >
                    {stripeEligible ? "Change" : "Set up"}
                  </Link>
                </div>
              </div>

              {stripeState.message && (
                <p role="alert" className="mt-4 rounded-xl border border-[#f0d2d2] bg-[#fff3f0] px-4 py-3 text-sm text-[#a33d3d]">
                  {stripeState.message}
                </p>
              )}
              {!verification.stripeConfigurationReady && verification.stripeConfigurationMessage && (
                <p className="mt-4 text-xs leading-5 text-[#936313]">{verification.stripeConfigurationMessage}</p>
              )}
            </div>
            <p className="mt-5 text-sm text-[#718078]">Stripe keeps your ID documents. LinkLedger sees only whether the check passed.</p>
          </section>
        )}
      </div>
    </main>
  );
}
