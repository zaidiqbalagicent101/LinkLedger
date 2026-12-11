import { connection } from "next/server";
import { AdminPayoutReviewForm } from "@/components/admin/AdminPayoutReviewForm";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function payoutStatusLabel(request: {
  status: string;
  stripeTransferId: string | null;
  stripePayoutId: string | null;
  failureReason: string | null;
}) {
  if (request.status === "PENDING") return "Awaiting review";
  if (request.status === "PROCESSING") {
    if (request.stripePayoutId) return "Bank payout processing";
    if (request.stripeTransferId) return "Transferred; bank payout pending";
    return "Transfer processing";
  }
  if (request.status === "COMPLETED") return "Paid to bank";
  if (request.status === "REJECTED") return "Rejected";
  if (request.status === "FAILED") {
    const reason = request.failureReason?.toLowerCase() ?? "";
    if (reason.includes("revers")) return "Stripe transfer reversed";
    if (reason.includes("cancel")) return "Bank payout canceled";
    return "Payout failed";
  }
  return request.status.replaceAll("_", " ").toLowerCase();
}

function formatAmount(amount: { toString(): string }, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount.toString()));
}

export default async function AdminPayoutsPage() {
  await connection();
  await requireRole("ADMIN");
  const requests = await prisma.payoutRequest.findMany({
    orderBy: [{ requestedAt: "desc" }, { id: "desc" }],
    take: 100,
    select: {
      id: true,
      amount: true,
      currency: true,
      status: true,
      requestedAt: true,
      processedAt: true,
      failureReason: true,
      stripeTransferId: true,
      stripePayoutId: true,
      publisher: { select: { fullName: true, email: true } },
    },
  });

  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 py-8 sm:px-7 sm:py-10 lg:px-9">
      <div className="mb-7">
        <p className="eyebrow">Publisher wallet withdrawals</p>
        <h1 className="mt-2 text-[30px] font-semibold">Payout requests</h1>
        <p className="mt-2 text-[12px] text-[#748179]">Approve a request to begin its Stripe transfer. A transfer is not a completed bank payout.</p>
      </div>
      <div className="overflow-x-auto border border-[#e0e7e2] bg-white">
        <table className="w-full min-w-[1120px] border-collapse text-left text-[11px]">
          <thead>
            <tr className="border-b bg-[#f8faf9] text-[#82918b]">
              <th className="px-4 py-3">Publisher</th>
              <th className="px-4 py-3">Requested</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Stripe transfer</th>
              <th className="px-4 py-3">Bank payout</th>
              <th className="px-4 py-3">Details</th>
              <th className="px-4 py-3">Review</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-b border-[#edf1ee] align-top last:border-0">
                <td className="px-4 py-4">
                  <span className="block font-semibold text-[#34443d]">{request.publisher.fullName}</span>
                  <span className="text-[#82918b]">{request.publisher.email}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-[#65736c]">{request.requestedAt.toLocaleString("en-US")}</td>
                <td className="whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums">{formatAmount(request.amount, request.currency)}</td>
                <td className="px-4 py-4 font-semibold text-[#466253]">{payoutStatusLabel(request)}</td>
                <td className="px-4 py-4 font-mono text-[10px]">{request.stripeTransferId ?? "—"}</td>
                <td className="px-4 py-4 font-mono text-[10px]">
                  {request.stripePayoutId ?? "—"}
                  {request.status === "COMPLETED" && request.processedAt && (
                    <span className="mt-1 block font-sans text-[#65736c]">Paid {request.processedAt.toLocaleString("en-US")}</span>
                  )}
                </td>
                <td className="max-w-[260px] px-4 py-4 text-[#65736c]">{request.failureReason ?? `Request ${request.id}`}</td>
                <td className="px-4 py-4">
                  {request.status === "PENDING" ? (
                    <AdminPayoutReviewForm payoutRequestId={request.id} />
                  ) : request.status === "PROCESSING" && !request.stripeTransferId && !request.stripePayoutId ? (
                    <AdminPayoutReviewForm payoutRequestId={request.id} retry />
                  ) : (
                    <span className="text-[#a0aaa4]">Reviewed</span>
                  )}
                </td>
              </tr>
            ))}
            {!requests.length && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[#82918b]">No payout requests yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}