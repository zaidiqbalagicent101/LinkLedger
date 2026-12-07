
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  PackageCheck,
  ShoppingBag,
  Clock3,
  CreditCard,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { OrderStatusBadge } from "@/components/advertiser/OrderStatusBadge";
import { AdvertiserAccountMenu } from "@/components/advertiser/AdvertiserAccountMenu";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdvertiserOrdersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-[#f3f6f4]" aria-busy="true" />}>
      <AdvertiserOrdersContent />
    </Suspense>
  );
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

async function AdvertiserOrdersContent() {
  await connection();

  const user = await requireRole("ADVERTISER");

  const orders = await prisma.order.findMany({
    where: { advertiserId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      websiteNameSnapshot: true,
      websiteUrlSnapshot: true,
      serviceNameSnapshot: true,
      agreedPrice: true,
      agreedCurrency: true,
      createdAt: true,
      status: true,
      paymentStatus: true,
    },
  });

  const orderCount = orders.length;
  const latestOrder = orders[0];

  const totalSpent = orders.reduce(
    (total, order) => total + Number(order.agreedPrice),
    0,
  );

  const formatCurrency = (amount: number, currency: string) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).format(amount);

  return (
    <main className="min-h-screen w-full bg-[#f3f6f4] text-[#12211c] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#e0e7e3] bg-white/80 backdrop-blur-xl">
        <div className="flex min-h-[68px] w-full items-center justify-between gap-4 px-5 sm:px-8 lg:px-12 2xl:px-16">
          <Link
            href="/"
            aria-label="LinkLedger home"
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#14966f] to-[#0a6149] text-lg font-bold text-white shadow-[0_6px_16px_-4px_rgba(14,122,90,0.5)] transition-transform group-hover:scale-105">
              L
            </span>
            <span className="text-[19px] font-extrabold tracking-[-0.7px] text-[#12211c]">
              LinkLedger
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/advertiser/marketplace"
              className="hidden min-h-[40px] items-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-[12px] font-bold !text-white shadow-[0_6px_16px_-8px_rgba(14,122,90,0.7)] transition-all hover:bg-[#0a6149] md:inline-flex"
            >
              <ShoppingBag size={15} />
              Browse marketplace
            </Link>

            <div className="hidden items-center gap-2 rounded-full border border-[#dcebe2] bg-[#f3f8f5] px-3 py-1.5 lg:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0e7a5a] opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0e7a5a]" />
              </span>
              <span className="text-[11px] font-bold tracking-[0.04em] text-[#28634d]">
                Advertiser workspace
              </span>
            </div>

            <AdvertiserAccountMenu />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate w-full overflow-hidden bg-[#08241c] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.07)_1px,transparent_0)] bg-[length:24px_24px]" />
        <div className="pointer-events-none absolute -right-24 -top-44 -z-10 h-[480px] w-[480px] rounded-full bg-[#1aa57a]/25 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-52 left-[20%] -z-10 h-[360px] w-[560px] rounded-full bg-[#0e7a5a]/30 blur-[110px]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-px bg-gradient-to-r from-transparent via-[#8de0b9]/40 to-transparent" />

        <div className="w-full px-5 pb-9 pt-10 sm:px-8 lg:px-12 lg:pb-11 lg:pt-14 2xl:px-16">
          <Link
            href="/advertiser/dashboard"
            className="mb-7 inline-flex items-center gap-2 text-[12px] font-semibold text-[#bcd5c9] transition-colors hover:text-white"
          >
            <ArrowLeft size={15} />
            Advertiser dashboard
          </Link>

          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-[760px]">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 backdrop-blur">
                <Sparkles size={13} className="text-[#8de0b9]" />
                <span className="text-[12px] font-semibold text-[#d6eee2]">
                  Your advertiser dashboard
                </span>
              </div>

              <h1 className="text-[38px] font-bold leading-[1.06] tracking-[-1.8px] sm:text-[50px] lg:text-[60px] 2xl:text-[68px]">
                Your orders,
                <br />
                <span className="bg-gradient-to-r from-[#8de0b9] via-[#b5f0d3] to-[#e8f8a8] bg-clip-text text-transparent">
                  all in one place.
                </span>
              </h1>

              <p className="mt-5 max-w-[600px] text-[15px] leading-7 text-[#bcd5c9] sm:text-[16px]">
                Track your publishing purchases, monitor payment status, and
                manage every order from one place.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/advertiser/marketplace"
                className="group inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-white px-6 text-[14px] font-bold !text-black shadow-xl shadow-black/20 transition-all hover:-translate-y-0.5 hover:bg-[#eaf6f0]"
              >
                <ShoppingBag size={17} />
                Explore marketplace
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>

              <span className="inline-flex items-center gap-2 px-1 text-[12px] font-medium text-[#bcd5c9]">
                <ShieldCheck size={16} className="text-[#8de0b9]" />
                Secure order tracking
              </span>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
            {[
              {
                label: "Total orders",
                value: String(orderCount),
                hint: "All your purchases",
                icon: <ShoppingBag size={18} />,
              },
              {
                label: "Total order value",
                value: formatCurrency(
                  totalSpent,
                  latestOrder?.agreedCurrency || "USD",
                ),
                hint: "Combined order value",
                icon: <CreditCard size={18} />,
              },
              {
                label: "Latest order",
                value: latestOrder ? formatDate(latestOrder.createdAt) : "—",
                hint: "Most recent purchase",
                icon: <Clock3 size={18} />,
              },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className={`bg-[#0b2f25]/90 p-5 backdrop-blur-sm lg:p-6 ${
                  index === 2 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <div className="mb-5 flex items-center justify-between text-[#8de0b9]">
                  <span className="text-[12px] font-semibold text-[#c0d7cc]">
                    {stat.label}
                  </span>
                  {stat.icon}
                </div>

                <p className="break-words text-[30px] font-bold leading-tight tracking-tight tabular-nums lg:text-[36px]">
                  {stat.value}
                </p>

                <p className="mt-2 text-[12px] text-[#9cbdae]">
                  {stat.hint}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main content */}
      <div className="w-full px-5 pb-14 pt-8 sm:px-8 lg:px-12 lg:pt-10 2xl:px-16">
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[28px] font-bold tracking-[-1px] text-[#12211c] sm:text-[32px]">
                My orders
              </h2>
              <p className="mt-1 text-[13px] leading-6 text-[#718078]">
                {orderCount} order{orderCount === 1 ? "" : "s"} · Track your
                purchases and payment progress.
              </p>
            </div>

            {orderCount > 0 && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#dcebe2] bg-white px-3.5 py-2 text-[11px] font-bold text-[#28634d]">
                <PackageCheck size={14} />
                Order history
              </span>
            )}
          </div>

          {orderCount ? (
            <div className="grid gap-5">
              {orders.map((order, index) => (
                <article
                  key={order.id}
                  className="group relative overflow-hidden rounded-3xl border border-[#e0e7e3] bg-white shadow-[0_10px_30px_-24px_rgba(18,33,28,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#bfd9cc] hover:shadow-[0_24px_50px_-28px_rgba(14,122,90,0.5)]"
                >
                  <div
                    className="absolute inset-y-0 left-0 w-1"
                    style={{
                      backgroundColor: index % 2 === 0 ? "#0e7a5a" : "#8de0b9",
                    }}
                  />

                  <div className="grid gap-5 p-5 pl-6 sm:p-6 sm:pl-7 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-center">
                    {/* Order details */}
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#dcebe2] bg-[#f0f7f3] text-[14px] font-extrabold text-[#0e7a5a] transition-colors group-hover:bg-[#eaf6f0]">
                        {order.websiteNameSnapshot.trim().charAt(0).toUpperCase() || "L"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-[16px] font-bold tracking-[-0.3px] text-[#203d33] sm:text-[17px]">
                            {order.serviceNameSnapshot}
                          </h3>

                          <OrderStatusBadge status={order.status} />
                          <OrderStatusBadge
                            status={order.paymentStatus}
                            kind="payment"
                          />
                        </div>

                        <a
                          href={order.websiteUrlSnapshot}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex max-w-full items-center gap-1 text-[12px] font-semibold text-[#28634d] transition-colors hover:text-[#0a6149]"
                        >
                          <span className="break-all">
                            {order.websiteNameSnapshot} · {order.websiteUrlSnapshot}
                          </span>
                          <ArrowUpRight size={13} className="shrink-0" />
                        </a>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#82918b]">
                            <CalendarDays size={13} />
                            {formatDate(order.createdAt)}
                          </span>

                          <span className="text-[11px] font-medium text-[#82918b]">
                            Order ID:{" "}
                            <span className="font-mono text-[#5f6f69]">
                              {order.id}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Price and action */}
                    <div className="flex items-center justify-between gap-4 border-t border-[#edf0ee] pt-4 lg:flex-col lg:items-end lg:justify-center lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      <div className="lg:text-right">
                        <p className="mb-1 text-[11px] font-semibold text-[#82918b]">
                          Order value
                        </p>
                        <strong className="whitespace-nowrap text-[23px] font-bold tracking-tight tabular-nums text-[#203d33]">
                          {formatCurrency(
                            Number(order.agreedPrice),
                            order.agreedCurrency,
                          )}
                        </strong>
                      </div>

                      <Link
                        href={`/advertiser/orders/${order.id}`}
                        className="group/button inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-[12px] font-bold !text-white shadow-[0_6px_16px_-8px_rgba(14,122,90,0.7)] transition-all hover:bg-[#0a6149]"
                      >
                        View details
                        <ArrowRight
                          size={14}
                          className="transition-transform group-hover/button:translate-x-0.5"
                        />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            /* Empty state */
            <div className="relative isolate w-full overflow-hidden rounded-[32px] border border-dashed border-[#c5d9ce] bg-white px-6 py-16 text-center sm:px-10 sm:py-24">
              <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-72 w-72 rounded-full bg-[#eaf6f0] blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-12 -z-10 h-64 w-64 rounded-full bg-[#f0f7f3] blur-3xl" />

              <div className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-[26px] border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a] shadow-[0_14px_34px_-20px_rgba(14,122,90,0.5)]">
                <PackageCheck size={36} strokeWidth={1.5} />
              </div>

              <div className="mx-auto mt-7 max-w-[480px]">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#dcebe2] bg-[#f3f8f5] px-3 py-1.5 text-[11px] font-bold text-[#28634d]">
                  <Sparkles size={12} />
                  Your journey starts here
                </div>

                <h2 className="text-[28px] font-bold tracking-[-1px] text-[#12211c] sm:text-[34px]">
                  No orders yet.
                </h2>

                <p className="mt-3 text-[14px] leading-7 text-[#718078]">
                  Your service purchases will appear here. Explore our
                  marketplace to discover publishers and start building your
                  publishing partnerships.
                </p>

                <Link
                  href="/advertiser/marketplace"
                  className="group mt-8 inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#0e7a5a] px-6 text-[14px] font-bold !text-white shadow-[0_10px_24px_-10px_rgba(14,122,90,0.6)] transition-all hover:-translate-y-0.5 hover:bg-[#0a6149]"
                >
                  <ShoppingBag size={17} />
                  Explore marketplace
                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </Link>
              </div>

              <div className="mx-auto mt-12 grid max-w-[640px] grid-cols-1 gap-4 border-t border-[#edf0ee] pt-8 text-left sm:grid-cols-3">
                {[
                  { icon: ShoppingBag, text: "1. Explore publishers" },
                  { icon: PackageCheck, text: "2. Purchase services" },
                  { icon: ShieldCheck, text: "3. Track your orders" },
                ].map(({ icon: Icon, text }) => (
                  <div
                    key={text}
                    className="flex items-center gap-2.5 sm:flex-col sm:text-center"
                  >
                    <Icon size={19} className="shrink-0 text-[#0e7a5a]" />
                    <span className="text-[12px] font-medium text-[#718078]">
                      {text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="mt-10 flex flex-col gap-2 border-t border-[#e0e7e3] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-5 text-[#82918b]">
            Your purchases and order information are available in your advertiser workspace.
          </p>

          <p className="text-[11px] font-medium text-[#a0aaa5]">
            LinkLedger advertiser workspace
          </p>
        </div>
      </div>
    </main>
  );
}
