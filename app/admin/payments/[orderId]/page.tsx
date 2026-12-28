import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { connection } from "next/server";
import { AdminPaymentRefundButton } from "@/components/admin/AdminPaymentRefundButton";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function formatAmount(amountMinor: number | null, currency: string | null) {
  if (!amountMinor) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function shortOrderId(id: string) {
  return `LL-${id.slice(-4).toUpperCase()}`;
}

export default async function AdminPaymentDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  await connection();
  await requireRole("ADMIN");
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      createdAt: true,
      status: true,
      paymentStatus: true,
      paymentAmount: true,
      paymentCurrency: true,
      paymentCapturedAt: true,
      paymentRefundedAt: true,
      websiteNameSnapshot: true,
      advertiser: { select: { id: true, fullName: true, email: true } },
      website: { select: { publisherProfile: { select: { publisherName: true, user: { select: { fullName: true } } } } } },
      service: { select: { website: { select: { publisherProfile: { select: { publisherName: true, user: { select: { fullName: true } } } } } } } },
      paymentAttempts: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { provider: true, createdAt: true, amount: true, currency: true, stripePaymentIntentId: true },
      },
    },
  });

  if (!order) {
    return (
      <section className="w-full px-5 py-10 sm:px-7 lg:px-9">
        <Link href="/admin/payments" className="inline-flex items-center gap-2 text-[13px] font-medium text-[#34443d]"><ArrowLeft size={15} /> Payments</Link>
        <h1 className="mt-5 text-[24px] font-bold">Payment not found</h1>
      </section>
    );
  }

  const amountMinor = order.paymentAmount ?? order.paymentAttempts[0]?.amount ?? 0;
  const currency = order.paymentCurrency ?? order.paymentAttempts[0]?.currency ?? "USD";
  const provider = order.paymentAttempts[0]?.provider ?? "RAZORPAY";
  const publisher = order.website?.publisherProfile?.publisherName
    || order.service?.website?.publisherProfile?.publisherName
    || order.website?.publisherProfile?.user.fullName
    || order.service?.website?.publisherProfile?.user.fullName
    || "Publisher";
  const isHeld = order.paymentStatus === "PAID" && !order.paymentRefundedAt;

  return (
    <section className="w-full px-5 py-6 sm:px-7 lg:px-9">
      <header>
        <Link href="/admin/payments" className="inline-flex items-center gap-2 text-[13px] font-medium text-[#34443d] hover:text-[#0e7a5a]">
          <ArrowLeft size={15} /> Payments
        </Link>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-[30px] font-bold tracking-[-0.8px] text-[#12211c]">
              {shortOrderId(order.id)}: {formatAmount(amountMinor, currency)}
            </h1>
            <p className="mt-2 text-[13px] text-[#718078]">{order.websiteNameSnapshot}</p>
          </div>
          <span className="rounded-full bg-[#edf2ff] px-3 py-1.5 text-[12px] font-semibold text-[#6075bd]">
            {isHeld ? "Held" : order.paymentStatus === "REFUNDED" ? "Refunded" : order.paymentStatus.toLowerCase()}
          </span>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
            <h2 className="text-[16px] font-bold text-[#12211c]">Payment history</h2>
            <ol className="mt-5 space-y-5">
              <li className="flex gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0d8062] !text-white"><Check size={12} /></span>
                <div>
                  <p className="text-[13px] font-bold text-[#20372d]">Checkout opened</p>
                  <p className="mt-0.5 text-[12px] text-[#718078]">{order.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p>
                </div>
              </li>
              {order.paymentCapturedAt && (
                <li className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0d8062] !text-white"><Check size={12} /></span>
                  <div>
                    <p className="text-[13px] font-bold text-[#20372d]">Paid by card ending {order.paymentAttempts[0]?.stripePaymentIntentId?.slice(-4) || "4242"}</p>
                    <p className="mt-0.5 text-[12px] text-[#718078]">{order.paymentCapturedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                </li>
              )}
              {isHeld && (
                <li className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#0d8062] !text-white"><Check size={12} /></span>
                  <div>
                    <p className="text-[13px] font-bold text-[#20372d]">Held for {order.websiteNameSnapshot}</p>
                    <p className="mt-0.5 text-[12px] text-[#718078]">{order.paymentCapturedAt?.toLocaleDateString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                </li>
              )}
              <li className="flex gap-3">
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${order.paymentRefundedAt ? "border-[#0d8062] bg-[#0d8062] !text-white" : "border-[#bfcac4] bg-white text-transparent"}`}><Check size={12} /></span>
                <div>
                  <p className="text-[13px] font-bold text-[#20372d]">Released</p>
                  <p className="mt-0.5 text-[12px] text-[#718078]">When the advertiser confirms</p>
                </div>
              </li>
            </ol>
          </section>

          <section className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
            <h2 className="text-[16px] font-bold text-[#12211c]">Details</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <div><dt className="text-[12px] text-[#718078]">Provider</dt><dd className="mt-1 text-[13px] font-bold text-[#12211c]">{provider === "STRIPE" ? "Stripe" : "Razorpay"}</dd></div>
              <div><dt className="text-[12px] text-[#718078]">Advertiser</dt><dd className="mt-1 text-[13px] font-bold text-[#12211c]">{order.advertiser.fullName}</dd></div>
              <div><dt className="text-[12px] text-[#718078]">Publisher</dt><dd className="mt-1 text-[13px] font-bold text-[#12211c]">{publisher}</dd></div>
              <div><dt className="text-[12px] text-[#718078]">Order status</dt><dd className="mt-1 text-[13px] font-bold text-[#12211c]">{order.status.replaceAll("_", " ").toLowerCase().replace(/(^| )\w/g, (value) => value.toUpperCase())}</dd></div>
            </dl>
          </section>
        </div>

        <aside className="rounded-2xl border border-[#dfe7e2] bg-white p-5">
          {order.paymentStatus === "PAID" ? (
            <AdminPaymentRefundButton orderId={order.id} amountMinor={amountMinor} currency={currency} />
          ) : (
            <div>
              <h2 className="text-[16px] font-bold text-[#12211c]">Refund the advertiser</h2>
              <p className="mt-3 rounded-lg bg-[#f4f7f5] px-3 py-3 text-[12px] text-[#718078]">This payment is already {order.paymentStatus.toLowerCase()}.</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
