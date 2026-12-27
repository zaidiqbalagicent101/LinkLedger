import Link from "next/link";
import { connection } from "next/server";
import { Search, Inbox } from "lucide-react";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const instant = false;

type AdminUsersPageProps = {
  searchParams: Promise<{ q?: string; role?: string }>;
};

const roleSchema = z.enum(["ADMIN", "PUBLISHER", "ADVERTISER"]);

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  await connection();

  const params = await searchParams;
  const query = params.q?.trim().slice(0, 120) ?? "";
  const role = roleSchema.safeParse(params.role);

  const [users, allCount, publisherCount, advertiserCount, adminCount] =
    await Promise.all([
      prisma.user.findMany({
        where: {
          ...(role.success ? { role: role.data } : {}),
          ...(query
            ? {
                OR: [
                  { fullName: { contains: query } },
                  { email: { contains: query } },
                  { publisherProfile: { is: { publisherName: { contains: query } } } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          lastLoginAt: true,
          publisherProfile: { select: { publisherName: true } },
          _count: { select: { sessions: true, orders: true, payoutRequests: true } },
        },
      }),
      prisma.user.count(),
      prisma.user.count({ where: { role: "PUBLISHER" } }),
      prisma.user.count({ where: { role: "ADVERTISER" } }),
      prisma.user.count({ where: { role: "ADMIN" } }),
    ]);

  return (
    <section className="w-full px-5 py-6 sm:px-7 lg:px-9">
      <h1 className="text-[32px] font-bold tracking-[-0.8px] text-[#12211c]">Users</h1>

      <nav aria-label="User roles" className="mt-6 flex flex-wrap gap-2">
        {[
          { label: "All", role: "ALL", count: allCount },
          { label: "Publishers", role: "PUBLISHER", count: publisherCount },
          { label: "Advertisers", role: "ADVERTISER", count: advertiserCount },
          { label: "Admins", role: "ADMIN", count: adminCount },
        ].map((tab) => {
          const active = (role.success ? role.data : "ALL") === tab.role;
          return (
            <Link
              key={tab.role}
              href={tab.role === "ALL" ? `/admin/users${query ? `?q=${encodeURIComponent(query)}` : ""}` : `/admin/users?role=${tab.role}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-[13px] font-bold ${active ? "border-[#102c23] bg-[#102c23] !text-white" : "border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"}`}
            >
              {tab.label} {tab.count}
            </Link>
          );
        })}
      </nav>

      <form action="/admin/users" className="mt-6">
        {role.success && <input type="hidden" name="role" value={role.data} />}
        <label className="block text-[12px] font-bold text-[#34443d]">Search</label>
        <div className="relative mt-2">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#82918b]" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Name, email or website"
            className="h-12 w-full rounded-lg border border-[#dce5df] bg-white pl-10 pr-4 text-[13px] outline-none focus:border-[#18805f]"
          />
        </div>
      </form>

      {/* Users Table */}
      {users.length ? (
        <section className="mt-6 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full table-fixed min-w-[820px] border-collapse text-left">
              <thead className="bg-[#f2f7f4] text-[12px] font-bold text-[#718078]">
                <tr>
                  <th className="w-[38%] px-5 py-4">User</th>
                  <th className="w-[18%] px-3 py-4">Role</th>
                  <th className="w-[14%] px-3 py-4">Joined</th>
                  <th className="w-[12%] px-3 py-4">Orders</th>
                  <th className="w-[12%] px-3 py-4">Status</th>
                  <th className="w-[6%] px-3 py-4"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1ee]">
                {users.map((user) => (
                  <tr key={user.id} className="text-[13px] transition-colors hover:bg-[#fbfcfb]">
                    <td className="px-5 py-4">
                      <span className="block font-bold text-[#12211c]">{user.fullName}</span>
                      <span className="mt-1 block truncate text-[12px] text-[#718078]">{user.email}</span>
                    </td>
                    <td className="px-3 py-4 font-medium text-[#34443d]">{user.role.charAt(0) + user.role.slice(1).toLowerCase()}</td>
                    <td className="px-3 py-4 text-[#34443d]">{user.createdAt.getFullYear()}</td>
                    <td className="px-3 py-4 font-medium tabular-nums text-[#34443d]">{user._count.orders}</td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1.5 text-[11px] font-bold ${user.status === "ACTIVE" ? "bg-[#e3f3e8] text-[#16734e]" : "bg-[#fde9e7] text-[#b42318]"}`}>
                        {user.status === "ACTIVE" ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-right">
                      <Link href={`/admin/users/${user.id}`} className="inline-flex min-h-10 items-center rounded-lg border border-[#dce5df] bg-white px-4 text-[12px] font-bold text-[#34443d] hover:bg-[#f8faf8]">Open</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        /* Empty State */
        <section className="mt-6 rounded-xl border border-dashed border-[#cbdcd1] bg-white px-6 py-14 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#edf6f0] text-[#0e7a5a]"><Inbox size={22} /></div>
          <h2 className="mt-4 text-[16px] font-semibold text-[#20372d]">No users found</h2>
          <p className="mt-1.5 text-[13px] text-[#718078]">Try changing your search or role filter.</p>
          <Link href="/admin/users" className="mt-5 inline-flex min-h-10 items-center rounded-lg border border-[#dce5df] px-4 text-[12px] font-bold text-[#34443d]">View all users</Link>
        </section>
      )}
    </section>
  );
}
