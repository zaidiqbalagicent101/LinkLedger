import Link from "next/link";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function shortOrderId(id: string) {
  return `LL-${id.slice(-4).toUpperCase()}`;
}

export default async function AdminDisputesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  await requireRole("ADMIN");
  const params = await searchParams;
  const tab = params.tab === "resolved" ? "resolved" : "open";

  const [disputes, openCount, resolvedCount] = await Promise.all([
    prisma.order.findMany({
      where: tab === "open"
        ? { status: { in: ["REVISION_REQUESTED", "CANCELLATION_REQUESTED"] } }
        : { status: { in: ["COMPLETED", "CANCELLED"] }, cancellationResponse: { not: null } },
      orderBy: [{ updatedAt: "desc" }],
      take: 100,
      select: {
        id: true,
        status: true,
        websiteNameSnapshot: true,
        paymentAmount: true,
        paymentCurrency: true,
        updatedAt: true,
        advertiser: { select: { fullName: true } },
        website: { select: { publisherProfile: { select: { publisherName: true } } } },
        service: { select: { website: { select: { publisherProfile: { select: { publisherName: true } } } } } },
      },
    }),
    prisma.order.count({ where: { status: { in: ["REVISION_REQUESTED", "CANCELLATION_REQUESTED"] } } }),
    prisma.order.count({ where: { status: { in: ["COMPLETED", "CANCELLED"] }, cancellationResponse: { not: null } } }),
  ]);

  return (
    <section className="w-full px-5 py-6 sm:px-7 lg:px-9">
      <h1 className="text-[32px] font-bold tracking-[-0.8px] text-[#12211c]">Disputes</h1>

      <nav aria-label="Dispute status" className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/admin/disputes?tab=open"
          className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-[13px] font-bold ${tab === "open" ? "border-[#102c23] bg-[#102c23] !text-white" : "border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"}`}
        >Open {openCount}</Link>
        <Link
          href="/admin/disputes?tab=resolved"
          className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-[13px] font-bold ${tab === "resolved" ? "border-[#102c23] bg-[#102c23] !text-white" : "border-[#dce5df] bg-white text-[#34443d] hover:bg-[#f8faf8]"}`}
        >Resolved {resolvedCount}</Link>
      </nav>

      <section className="mt-6 overflow-hidden rounded-xl border border-[#dfe7e2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed min-w-[760px] border-collapse text-left">
            <thead className="bg-[#f2f7f4] text-[11px] font-bold text-[#718078]">
              <tr>
                <th className="w-[32%] px-5 py-4">Order</th>
                <th className="w-[20%] px-3 py-4">Advertiser</th>
                <th className="w-[18%] px-3 py-4">Publisher</th>
                <th className="w-[16%] px-3 py-4">Updated</th>
                <th className="w-[14%] px-3 py-4"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1ee]">
              {disputes.map((dispute) => {
                const publisher = dispute.website?.publisherProfile?.publisherName
                  ?? dispute.service?.website?.publisherProfile?.publisherName
                  ?? "Publisher";
                return (
                  <tr key={dispute.id} className="text-[13px] hover:bg-[#fbfcfb]">
                    <td className="px-5 py-4">
                      <span className="block font-bold text-[#12211c]">{shortOrderId(dispute.id)}: {dispute.status === "REVISION_REQUESTED" ? "delivery dispute" : "cancellation dispute"}</span>
                      <span className="mt-1 block truncate text-[12px] text-[#718078]">{dispute.websiteNameSnapshot}</span>
                    </td>
                    <td className="px-3 py-4 font-medium text-[#34443d]">{dispute.advertiser.fullName}</td>
                    <td className="px-3 py-4 text-[#34443d]">{publisher}</td>
                    <td className="px-3 py-4 text-[#718078]">{dispute.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</td>
                    <td className="px-3 py-4 text-right">
                      <Link href={`/admin/disputes/${dispute.id}`} className="inline-flex min-h-10 items-center rounded-lg border border-[#dce5df] bg-white px-4 text-[12px] font-bold text-[#34443d] hover:bg-[#f8faf8]">Open</Link>
                    </td>
                  </tr>
                );
              })}
              {!disputes.length && (
                <tr><td colSpan={5} className="px-5 py-12 text-center"><p className="text-[15px] font-semibold text-[#20372d]">No {tab} disputes</p><p className="mt-1.5 text-[12px] text-[#718078]">New disputes will appear here.</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
