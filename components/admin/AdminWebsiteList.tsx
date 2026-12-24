import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Inbox } from "lucide-react";
import { getAgeInDays } from "@/lib/admin-dashboard-policy";
import { prisma } from "@/lib/prisma";
import type { WebsiteApprovalStatus } from "@/generated/prisma/enums";

const tabs: { status: WebsiteApprovalStatus; label: string }[] = [
  { status: "PENDING", label: "Waiting" },
  { status: "APPROVED", label: "Approved" },
  { status: "REJECTED", label: "Rejected" },
];

export async function AdminWebsiteList({
  status = "PENDING",
}: {
  status?: WebsiteApprovalStatus;
}) {
  await connection();
  const [websites, waitingCount, approvedCount, rejectedCount] = await Promise.all([
    prisma.publisherWebsite.findMany({
      where: { approvalStatus: status },
      orderBy: status === "PENDING" ? { createdAt: "asc" } : { createdAt: "desc" },
      select: {
        id: true,
        websiteName: true,
        websiteUrl: true,
        monthlyTraffic: true,
        approvalStatus: true,
        createdAt: true,
        reviewedAt: true,
        publisherProfile: {
          select: {
            publisherName: true,
            user: { select: { fullName: true } },
          },
        },
        searchConsoleMetric: { select: { id: true } },
        bingWebmasterMetric: { select: { id: true } },
      },
    }),
    prisma.publisherWebsite.count({ where: { approvalStatus: "PENDING" } }),
    prisma.publisherWebsite.count({ where: { approvalStatus: "APPROVED" } }),
    prisma.publisherWebsite.count({ where: { approvalStatus: "REJECTED" } }),
  ]);
  const counts = { PENDING: waitingCount, APPROVED: approvedCount, REJECTED: rejectedCount };

  return (
    <section className="w-full px-5 py-5 sm:px-7 lg:px-9">
      <h1 className="text-[25px] font-bold tracking-[-0.5px] text-[#12211c]">Website reviews</h1>
      <p className="mt-1 text-[12px] text-[#718078]">Oldest first.</p>

      <nav aria-label="Website review status" className="mt-5 flex flex-wrap gap-2 ">
        {tabs.map((tab) => (
          <Link
            key={tab.status}
            href={tab.status === "PENDING" ? "/admin/websites/pending" : tab.status === "APPROVED" ? "/admin/websites/approved" : "/admin/websites/rejected"}
            aria-current={status === tab.status ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-lg border px-3.5 text-[11px] font-semibold transition-colors ${status === tab.status ? "border-[#0b3025] bg-[#0b3025] !text-white" : "border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"}`}
          >
            {tab.label} {counts[tab.status]}
          </Link>
        ))}
      </nav>

      {websites.length ? (
        <section className="mt-5 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[790px] border-collapse text-left">
              <thead className="bg-[#f2f7f4] text-[10px] font-semibold text-[#718078]">
                <tr>
                  <th className="px-4 py-3">Website</th>
                  <th className="px-4 py-3">Publisher</th>
                  <th className="px-4 py-3">Ownership</th>
                  <th className="px-4 py-3 text-right">Traffic</th>
                  <th className="px-4 py-3 text-right">{status === "PENDING" ? "Waiting" : "Reviewed"}</th>
                  <th className="px-4 py-3"><span className="sr-only">Review website</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1ee]">
                {websites.map((website) => {
                  const proof = website.searchConsoleMetric
                    ? "Search Console"
                    : website.bingWebmasterMetric
                      ? "Bing Webmaster"
                      : "Not proven";
                  const ownershipClass = proof === "Not proven"
                    ? "bg-[#fde9e7] text-[#b42318]"
                    : "bg-[#e2f2e9] text-[#16734e]";
                  return (
                    <tr key={website.id} className="text-[11px]">
                      <td className="px-4 py-3">
                        <Link href={`/admin/websites/${website.id}`} className="block truncate font-semibold text-[#20372d] hover:text-[#0e7a5a]">{website.websiteName}</Link>
                        <a href={website.websiteUrl} target="_blank" rel="noreferrer" className="mt-0.5 block truncate text-[10px] text-[#718078] hover:text-[#0e7a5a]">{website.websiteUrl.replace(/^https?:\/\//, "")}</a>
                      </td>
                      <td className="px-4 py-3">{website.publisherProfile.user.fullName}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${ownershipClass}`}>{proof}</span></td>
                      <td className="px-4 py-3 text-right tabular-nums">{website.monthlyTraffic.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-[#68776f]">{status === "PENDING" ? `${getAgeInDays(website.createdAt)} days` : website.reviewedAt?.toLocaleDateString() ?? "—"}</td>
                      <td className="px-4 py-3 text-right"><Link href={`/admin/websites/${website.id}`} className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-[10px] font-semibold ${status === "PENDING" ? "bg-[#0e8061] !text-white hover:bg-[#096a50]" : "border border-[#dce5df] bg-white !text-white hover:bg-[#f6f8f7]"}`}>{status === "PENDING" ? "Review" : "View"}{status !== "PENDING" && <ArrowRight size={13} />}</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="mt-5 rounded-xl border border-dashed border-[#cbdcd1] bg-white px-6 py-12 text-center">
          <div className="mx-auto grid size-11 place-items-center rounded-xl bg-[#edf6f0] text-[#0e7a5a]"><Inbox size={21} /></div>
          <h2 className="mt-3 text-[14px] font-semibold">No websites in this review tab</h2>
          <p className="mt-1 text-[11px] text-[#718078]">Website submissions will appear here.</p>
        </section>
      )}

      {status === "PENDING" && <p className="mt-4 text-[11px] text-[#718078]">Websites without proof of ownership cannot be approved.</p>}
    </section>
  );
}
