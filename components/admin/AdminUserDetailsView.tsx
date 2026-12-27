import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { AdminUserStatusForm } from "@/components/admin/AdminUserStatusForm";

export function AdminUserDetailsView({
  user,
  isSelf,
}: {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    status: "ACTIVE" | "INACTIVE";
    lastLoginAt: Date | null;
    _count: { orders: number };
    publisherWallets: Array<{ totalEarned: unknown; availableBalance: unknown; currency: string }>;
    payoutRequests: Array<{ id: string; amount: unknown; currency: string; requestedAt: Date }>;
    publisherProfile: null | {
      websites: Array<{ id: string; websiteName: string; websiteUrl: string; approvalStatus: string; createdAt: Date; _count: { services: number } }>;
    };
  };
  isSelf: boolean;
}) {
  const wallet = user.publisherWallets[0];
  const roleLabel = user.role.charAt(0) + user.role.slice(1).toLowerCase();
  const formatMoney = (value: unknown, currency: string) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(value ?? 0));

  return (
    <section className="w-full px-5 py-6 sm:px-7 lg:px-9">
      <header>
        <Link href="/admin/users" className="inline-flex items-center gap-2 text-[13px] font-medium text-[#34443d] hover:text-[#0e7a5a]">
          <ArrowLeft size={15} /> Users
        </Link>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-[30px] font-bold tracking-[-0.8px] text-[#12211c]">{user.fullName}</h1>
            <p className="mt-2 text-[13px] text-[#718078]">{roleLabel === "Publisher" ? "Publisher" : roleLabel}, {user.email}</p>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${user.status === "ACTIVE" ? "bg-[#e3f3e8] text-[#16734e]" : "bg-[#fde9e7] text-[#b42318]"}`}>
            {user.status === "ACTIVE" ? "Active" : "Deactivated"}
          </span>
        </div>
      </header>

      <section className="mt-6 overflow-hidden rounded-2xl border border-[#dfe7e2] bg-white">
        <dl className="grid divide-y divide-[#edf1ee] sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
          <div className="px-5 py-5">
            <dt className="text-[12px] font-bold text-[#718078]">Orders completed</dt>
            <dd className="mt-1 text-[24px] font-bold text-[#12211c]">{user._count.orders}</dd>
            <p className="mt-1 text-[12px] text-[#718078]">0 cancelled</p>
          </div>
          <div className="px-5 py-5">
            <dt className="text-[12px] font-bold text-[#718078]">Rating</dt>
            <dd className="mt-1 text-[24px] font-bold text-[#12211c]">Not rated</dd>
            <p className="mt-1 text-[12px] text-[#718078]">No reviews yet</p>
          </div>
          <div className="px-5 py-5">
            <dt className="text-[12px] font-bold text-[#718078]">Earned</dt>
            <dd className="mt-1 text-[24px] font-bold text-[#12211c]">{formatMoney(wallet?.totalEarned, wallet?.currency ?? "USD")}</dd>
            <p className="mt-1 text-[12px] text-[#718078]">{formatMoney(wallet?.availableBalance, wallet?.currency ?? "USD")} available</p>
          </div>
          <div className="px-5 py-5">
            <dt className="text-[12px] font-bold text-[#718078]">Last login</dt>
            <dd className="mt-1 text-[24px] font-bold text-[#12211c]">{user.lastLoginAt ? user.lastLoginAt.toLocaleDateString("en-US", { weekday: "long" }) : "Never"}</dd>
            <p className="mt-1 text-[12px] text-[#718078]">{user.lastLoginAt?.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) ?? "No login recorded"}</p>
          </div>
        </dl>
      </section>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {user.publisherProfile && (
            <section className="overflow-hidden rounded-2xl border border-[#dfe7e2] bg-white">
              <table className="w-full table-fixed border-collapse text-left">
                <thead className="border-b border-[#edf1ee] text-[12px] font-bold text-[#718078]">
                  <tr><th className="w-[55%] px-5 py-4">Website</th><th className="w-[30%] px-3 py-4">Status</th><th className="w-[15%] px-3 py-4 text-right">Services</th></tr>
                </thead>
                <tbody className="divide-y divide-[#edf1ee]">
                  {user.publisherProfile.websites.map((website) => (
                    <tr key={website.id} className="text-[13px]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e7eef5] text-[12px] font-bold text-[#365b78]">{website.websiteName.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</span>
                          <div className="min-w-0">
                            <Link href={`/admin/websites/${website.id}`} className="block truncate font-bold text-[#12211c] hover:text-[#0e7a5a]">{website.websiteName}</Link>
                            <span className="mt-1 block truncate text-[12px] text-[#718078]">{website.websiteUrl.replace(/^https?:\/\//, "")}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1.5 text-[11px] font-bold ${website.approvalStatus === "APPROVED" ? "bg-[#e3f3e8] text-[#16734e]" : website.approvalStatus === "PENDING" ? "bg-[#fff1d5] text-[#98620d]" : "bg-[#fde9e7] text-[#b42318]"}`}>
                          {website.approvalStatus === "PENDING" ? "In review" : website.approvalStatus === "APPROVED" ? "Approved" : "Needs changes"}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-right font-bold text-[#34443d]">{website._count.services}</td>
                    </tr>
                  ))}
                  {!user.publisherProfile.websites.length && <tr><td colSpan={3} className="px-5 py-10 text-center text-[12px] text-[#718078]">No websites submitted.</td></tr>}
                </tbody>
              </table>
            </section>
          )}

          <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
            <h2 className="text-[16px] font-bold text-[#12211c]">Recent activity</h2>
            <ol className="mt-5 space-y-5">
              {user.payoutRequests.slice(0, 3).map((payout) => (
                <li key={payout.id} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0d8062] text-white"><Check size={12} /></span>
                  <div><p className="text-[13px] font-bold text-[#20372d]">Withdrawal requested</p><p className="mt-0.5 text-[12px] text-[#718078]">WD-{payout.id.slice(-4).toUpperCase()}, {formatMoney(payout.amount, payout.currency)} · {payout.requestedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p></div>
                </li>
              ))}
              {user.publisherProfile?.websites.slice(0, 2).map((website) => (
                <li key={website.id} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0d8062] text-white"><Check size={12} /></span>
                  <div><p className="text-[13px] font-bold text-[#20372d]">Website submitted</p><p className="mt-0.5 text-[12px] text-[#718078]">{website.websiteName}, {website.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p></div>
                </li>
              ))}
              {!user.payoutRequests.length && !user.publisherProfile?.websites.length && <li className="text-[12px] text-[#718078]">No recent activity.</li>}
            </ol>
          </section>
        </div>

        <aside className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
          <h2 className="text-[16px] font-bold text-[#12211c]">Account access</h2>
          <p className="mt-3 text-[13px] leading-5 text-[#718078]">{user.status === "ACTIVE" ? "Deactivating logs this account out and hides all services. Open orders stay open for the advertisers." : "This account is deactivated. Reactivating restores access to its services and account."}</p>
          <div className="mt-5"><AdminUserStatusForm userId={user.id} status={user.status} isSelf={isSelf} /></div>
        </aside>
      </div>
    </section>
  );
}
