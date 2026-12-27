"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  Bell,
  Laptop,
  LogOut,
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

const tabs = [
  { id: "profile", label: "Profile", href: "/publisher/onboarding", icon: UserRound },
  { id: "security", label: "Security", href: "/publisher/settings", icon: ShieldCheck },
  { id: "verification", label: "Verification", href: "/publisher/settings?tab=verification", icon: ShieldCheck },
  { id: "notifications", label: "Notifications", href: "/publisher/settings?tab=notifications", icon: Bell },
];

export function PublisherSettingsClient({
  tab,
  sessions,
  currentSessionId,
}: {
  tab: string;
  sessions: Array<{ id: string; createdAt: Date; expiresAt: Date }>;
  currentSessionId?: string;
}) {
  const [passwordState, passwordAction, passwordPending] = useActionState<PublisherPasswordState, FormData>(
    changePublisherPasswordAction,
    {},
  );

  const activeTab = tabs.find((item) => item.id === tab)?.id ?? "security";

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
          <section className="mt-6 rounded-2xl border border-[#dfe7e2] bg-white p-6">
            <h2 className="text-lg font-bold">Account verification</h2>
            <p className="mt-2 text-sm text-[#718078]">Verify your email and connected publisher properties from this section.</p>
            <Link href="/publisher/websites" className="mt-5 inline-flex h-11 items-center rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white">Manage websites</Link>
          </section>
        )}

        {activeTab === "notifications" && (
          <section className="mt-6 rounded-2xl border border-[#dfe7e2] bg-white p-6">
            <h2 className="text-lg font-bold">Notifications</h2>
            <p className="mt-2 text-sm text-[#718078]">Notification preferences are managed through account alerts.</p>
            <button className="mt-5 h-11 rounded-xl border border-[#cfdad4] px-5 text-sm font-bold" type="button">Email notifications enabled</button>
          </section>
        )}
      </div>
    </main>
  );
}
