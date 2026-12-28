"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  Bell,
  CheckCircle2,
  Laptop,
  LogOut,
  Mail,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import {
  changeAdvertiserPasswordAction,
  closeAdvertiserAccountAction,
  logoutOtherAdvertiserSessionsAction,
  updateAdvertiserProfileAction,
  type AdvertiserPasswordSettingsState,
  type AdvertiserProfileSettingsState,
  type AdvertiserSettingsActionState,
} from "@/lib/advertiser-settings-actions";

type SettingsTab = "profile" | "security" | "verification" | "notifications";
type ActiveSession = { id: string; createdAt: Date; expiresAt: Date };

const tabs: { id: SettingsTab; label: string; href: string; icon: typeof UserRound }[] = [
  { id: "profile", label: "Profile", href: "/advertiser/settings?tab=profile", icon: UserRound },
  { id: "security", label: "Security", href: "/advertiser/settings", icon: ShieldCheck },
  { id: "verification", label: "Verification", href: "/advertiser/settings?tab=verification", icon: CheckCircle2 },
  { id: "notifications", label: "Notifications", href: "/advertiser/settings?tab=notifications", icon: Bell },
];

const inputClass = "mt-2 h-11 w-full rounded-lg border border-[#d5ded8] bg-white px-3 text-sm text-[#12211c] outline-none focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10";
const labelClass = "block text-[12px] font-semibold text-[#364741]";
const panelClass = "rounded-xl border border-[#dfe7e2] bg-white p-5 sm:p-6";

export function AdvertiserSettingsClient({
  tab,
  profile,
  sessions,
  currentSessionId,
}: {
  tab: SettingsTab;
  profile: { fullName: string; email: string; country: string };
  sessions: ActiveSession[];
  currentSessionId?: string;
}) {
  const [profileState, profileAction, profilePending] = useActionState<AdvertiserProfileSettingsState | undefined, FormData>(updateAdvertiserProfileAction, undefined);
  const [passwordState, passwordAction, passwordPending] = useActionState<AdvertiserPasswordSettingsState | undefined, FormData>(changeAdvertiserPasswordAction, undefined);
  const [closeState, closeAction, closePending] = useActionState<AdvertiserSettingsActionState | undefined, FormData>(closeAdvertiserAccountAction, undefined);

  return (
    <main className="min-h-full bg-[#f3f7f4] px-4 py-6 text-[#12211c] sm:px-6 lg:px-8 lg:py-8">
      <div className="w-full">
        <h1 className="text-[26px] font-bold tracking-[-0.7px]">Settings</h1>
        <nav className="mt-6 flex gap-2 overflow-x-auto pb-1" aria-label="Settings sections">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = item.id === tab;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors ${active ? "border-[#0e7a5a] bg-[#0e7a5a] !text-white" : "border-[#dfe7e2] bg-white text-[#203d33] hover:border-[#b8d9cb]"}`}
              >
                <Icon size={16} className="sm:hidden" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {tab === "profile" && (
          <section className={`${panelClass} mt-6 max-w-3xl`}>
            <h2 className="text-[17px] font-bold">Profile information</h2>
            <p className="mt-1 text-[12px] text-[#718078]">Manage the personal details used in your advertiser account.</p>
            <form action={profileAction} className="mt-5 space-y-4">
              <label className={labelClass}>
                Full name
                <input className={inputClass} name="fullName" defaultValue={profile.fullName} autoComplete="name" required maxLength={191} />
                {profileState?.errors?.fullName && <span className="mt-1 block font-normal text-red-700">{profileState.errors.fullName}</span>}
              </label>
              <label className={labelClass}>
                Email address
                <input className={`${inputClass} bg-[#f5f7f5] text-[#718078]`} value={profile.email} readOnly />
                <span className="mt-1 block font-normal text-[#82918b]">Email changes require a separate verification flow.</span>
              </label>
              <label className={labelClass}>
                Country
                <input className={inputClass} name="country" defaultValue={profile.country} autoComplete="country-name" required maxLength={100} />
                {profileState?.errors?.country && <span className="mt-1 block font-normal text-red-700">{profileState.errors.country}</span>}
              </label>
              {profileState?.message && <p className="text-sm font-medium text-[#176b50]" role="status">{profileState.message}</p>}
              <button type="submit" disabled={profilePending} className="inline-flex h-11 items-center rounded-lg bg-[#0e7a5a] px-5 text-sm font-bold text-white hover:bg-[#0a6149] disabled:opacity-60">
                {profilePending ? "Saving…" : "Save profile"}
              </button>
            </form>
          </section>
        )}

        {tab === "security" && (
          <>
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <section className={panelClass}>
                <h2 className="text-[17px] font-bold">Password</h2>
                <form action={passwordAction} className="mt-4 space-y-4">
                  <label className={labelClass}>
                    Current password
                    <input className={inputClass} name="currentPassword" type="password" autoComplete="current-password" required />
                    {passwordState?.errors?.currentPassword && <span className="mt-1 block font-normal text-red-700">{passwordState.errors.currentPassword}</span>}
                  </label>
                  <label className={labelClass}>
                    New password
                    <input className={inputClass} name="newPassword" type="password" autoComplete="new-password" required />
                    {passwordState?.errors?.newPassword && <span className="mt-1 block font-normal text-red-700">{passwordState.errors.newPassword}</span>}
                  </label>
                  <label className={labelClass}>
                    Confirm new password
                    <input className={inputClass} name="confirmPassword" type="password" autoComplete="new-password" required />
                    {passwordState?.errors?.confirmPassword && <span className="mt-1 block font-normal text-red-700">{passwordState.errors.confirmPassword}</span>}
                  </label>
                  <p className="text-[11px] text-[#718078]">Use at least 8 characters, including a letter and a number.</p>
                  <button type="submit" disabled={passwordPending} className="inline-flex h-11 items-center rounded-lg bg-[#0e7a5a] px-5 text-sm font-bold text-white hover:bg-[#0a6149] disabled:opacity-60">
                    {passwordPending ? "Changing…" : "Change password"}
                  </button>
                </form>
              </section>

              <section className={panelClass}>
                <h2 className="text-[17px] font-bold">Active sessions</h2>
                <div className="mt-3 divide-y divide-[#edf1ef]">
                  {sessions.map((session, index) => {
                    const isCurrent = session.id === currentSessionId;
                    const DeviceIcon = index === 0 ? Laptop : Smartphone;
                    return (
                      <div key={session.id} className="flex items-center gap-3 py-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#eff7f3] text-[#0e7a5a]"><DeviceIcon size={17} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-bold">{isCurrent ? "This device" : "Active session"}</p>
                          <p className="mt-0.5 text-[11px] text-[#718078]">{isCurrent ? "Current session" : `Active since ${new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(session.createdAt)}`}</p>
                        </div>
                        {isCurrent && <span className="rounded-full bg-[#dcf2e7] px-2.5 py-1 text-[10px] font-bold text-[#0a6149]">Current</span>}
                      </div>
                    );
                  })}
                  {sessions.length === 0 && <p className="py-4 text-sm text-[#718078]">No active sessions found.</p>}
                </div>
                <form action={logoutOtherAdvertiserSessionsAction}>
                  <button type="submit" className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg border border-[#cfdad4] bg-white px-4 text-[12px] font-bold hover:bg-[#f8fbf9]">
                    <LogOut size={14} /> Log out other devices
                  </button>
                </form>
              </section>
            </div>

            <section className={`${panelClass} mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
              <div>
                <h2 className="text-[17px] font-bold">Close advertiser account</h2>
                <p className="mt-1 max-w-2xl text-[12px] leading-5 text-[#718078]">Account closure is unavailable while orders or requests are active. Historical records are retained.</p>
                {closeState?.message && <p className="mt-2 text-sm font-medium text-red-700" role="alert">{closeState.message}</p>}
              </div>
              <form action={closeAction} onSubmit={(event) => {
                if (!window.confirm("Close your advertiser account? You will be signed out.")) event.preventDefault();
              }}>
                <button type="submit" disabled={closePending} className="h-10 shrink-0 rounded-lg border border-[#efb7b1] px-4 text-[12px] font-bold text-[#b23a32] hover:bg-[#fff3f1] disabled:opacity-60">
                  {closePending ? "Closing…" : "Close account"}
                </button>
              </form>
            </section>
          </>
        )}

        {tab === "verification" && (
          <section className={`${panelClass} mt-6 max-w-3xl`}>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#e5f3e9] text-[#14704d]"><CheckCircle2 size={19} /></span>
              <div>
                <h2 className="text-[17px] font-bold">Account status</h2>
                <p className="mt-1 text-[12px] text-[#718078]">Your advertiser account is active and can access marketplace, orders, and requests.</p>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3 border-t border-[#edf1ee] pt-4">
              <Mail size={17} className="text-[#0e7a5a]" />
              <div>
                <p className="text-[12px] font-semibold text-[#203d33]">Account email</p>
                <p className="mt-0.5 text-[13px] text-[#52645c]">{profile.email}</p>
              </div>
            </div>
          </section>
        )}

        {tab === "notifications" && (
          <section className={`${panelClass} mt-6 max-w-3xl`}>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eff7f3] text-[#0e7a5a]"><Bell size={18} /></span>
              <div>
                <h2 className="text-[17px] font-bold">Notifications</h2>
                <p className="mt-1 text-[12px] text-[#718078]">There are no saved notification preferences for advertiser accounts yet.</p>
              </div>
            </div>
            <p className="mt-4 border-t border-[#edf1ee] pt-4 text-[12px] leading-5 text-[#52645c]">
              Account verification and password recovery emails are sent when requested. Order and request activity remains available in your workspace.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
