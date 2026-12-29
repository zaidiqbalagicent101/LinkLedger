"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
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
  saveAdvertiserNotificationPreferencesAction,
  updateAdvertiserProfileAction,
  type AdvertiserPasswordSettingsState,
  type AdvertiserNotificationPreferences,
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
const defaultNotificationPreferences: AdvertiserNotificationPreferences = {
  liveLink: { email: true, app: true },
  offerReply: { email: true, app: true },
  dueOrder: { email: true, app: true },
  message: { email: false, app: true },
  payment: { email: true, app: true },
  newWebsite: { email: false, app: false },
};
const notificationRows: { key: keyof AdvertiserNotificationPreferences; title: string; detail: string }[] = [
  { key: "liveLink", title: "A draft or live link is ready", detail: "You need to review it" },
  { key: "offerReply", title: "A publisher answers my offer", detail: "Accepted, countered or declined" },
  { key: "dueOrder", title: "An order is due or overdue", detail: "One day before, then on the day" },
  { key: "message", title: "I get a message", detail: "Email only if unread for 30 minutes" },
  { key: "payment", title: "Payments and refunds", detail: "Receipts are always emailed" },
  { key: "newWebsite", title: "New websites match my shortlist niches", detail: "Once a week at most" },
];

export function AdvertiserSettingsClient({
  tab,
  profile,
  sessions,
  currentSessionId,
  notificationPreferences,
}: {
  tab: SettingsTab;
  profile: { fullName: string; email: string; country: string };
  sessions: ActiveSession[];
  currentSessionId?: string;
  notificationPreferences: AdvertiserNotificationPreferences | null;
}) {
  const [profileState, profileAction, profilePending] = useActionState<AdvertiserProfileSettingsState | undefined, FormData>(updateAdvertiserProfileAction, undefined);
  const [passwordState, passwordAction, passwordPending] = useActionState<AdvertiserPasswordSettingsState | undefined, FormData>(changeAdvertiserPasswordAction, undefined);
  const [closeState, closeAction, closePending] = useActionState<AdvertiserSettingsActionState | undefined, FormData>(closeAdvertiserAccountAction, undefined);
  const [isChanging, startChanging] = useTransition();
  const [notificationValues, setNotificationValues] = useState<AdvertiserNotificationPreferences>(
    notificationPreferences ?? defaultNotificationPreferences,
  );
  const [notificationMessage, setNotificationMessage] = useState("");

  function updateNotificationPreference(
    key: keyof AdvertiserNotificationPreferences,
    channel: "email" | "app",
    checked: boolean,
  ) {
    setNotificationValues((current) => ({
      ...current,
      [key]: { ...current[key], [channel]: checked },
    }));
    setNotificationMessage("");
  }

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
          <section className={`${panelClass} mt-6`}>
            <h2 className="text-[20px] font-bold">Notification settings</h2>
            <p className="mt-1 text-sm text-[#52645c]">Email goes to {profile.email}</p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                startChanging(async () => {
                  const result = await saveAdvertiserNotificationPreferencesAction(notificationValues);
                  setNotificationMessage(result.message);
                });
              }}
            >
              <div className="mt-5 overflow-x-auto rounded-lg border border-[#dfe7e2]">
                <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                  <thead className="bg-[#f3f7f4] text-[12px] text-[#52645c]">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Tell me when</th>
                      <th scope="col" className="w-[18%] px-4 py-3 text-center font-semibold">Email</th>
                      <th scope="col" className="w-[18%] px-4 py-3 text-center font-semibold">In the app</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notificationRows.map((row) => (
                      <tr key={row.key} className="border-t border-[#edf1ee]">
                        <th scope="row" className="px-4 py-3.5 text-left font-semibold">
                          <span className="block">{row.title}</span>
                          <span className="mt-0.5 block font-normal text-[#52645c]">{row.detail}</span>
                        </th>
                        {(["email", "app"] as const).map((channel) => (
                          <td key={channel} className="px-4 py-3.5 text-center">
                            <input
                              type="checkbox"
                              className="size-[18px] accent-[#0e7a5a]"
                              checked={notificationValues[row.key][channel]}
                              aria-label={`${row.title}: ${channel === "email" ? "email" : "in the app"}`}
                              onChange={(event) => updateNotificationPreference(row.key, channel, event.target.checked)}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="submit" disabled={isChanging} className="inline-flex h-11 items-center rounded-lg bg-[#0e7a5a] px-5 text-sm font-bold text-white hover:bg-[#0a6149] disabled:opacity-60">
                  {isChanging ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  disabled={isChanging}
                  onClick={() => {
                    setNotificationValues(notificationPreferences ?? defaultNotificationPreferences);
                    setNotificationMessage("");
                  }}
                  className="inline-flex h-11 items-center rounded-lg border border-[#cfdad4] bg-white px-5 text-sm font-bold hover:bg-[#f8fbf9] disabled:opacity-60"
                >
                  Cancel
                </button>
                {notificationMessage && <p className="text-sm font-medium text-[#176b50]" role="status">{notificationMessage}</p>}
              </div>
            </form>
          </section>
        )}
      </div>
    </main>
  );
}
