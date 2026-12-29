import Link from "next/link";
import { connection } from "next/server";
import { Bell, CheckCheck } from "lucide-react";
import { markAdvertiserNotificationsReadAction } from "@/lib/notification-actions";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdvertiserNotificationsPage() {
  await connection();
  const user = await requireRole("ADVERTISER");
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
  });
  const unreadCount = notifications.filter((notification) => notification.readAt === null).length;

  return (
    <main className="min-h-full bg-[#f3f7f4] px-4 py-6 text-[#12211c] sm:px-6 lg:px-8 lg:py-8">
      <div className="w-full">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#52645c]"><Bell size={16} /> Notifications</p>
            <h1 className="mt-1 text-[26px] font-bold">Your updates</h1>
          </div>
          {unreadCount > 0 && (
            <form action={markAdvertiserNotificationsReadAction}>
              <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#cfdad4] bg-white px-4 text-sm font-semibold hover:bg-[#f8fbf9]">
                <CheckCheck size={16} /> Mark all read
              </button>
            </form>
          )}
        </header>

        <section className="mt-5 overflow-hidden rounded-lg border border-[#dfe7e2] bg-white" aria-label="Recent notifications">
          {notifications.length > 0 ? (
            <ul className="divide-y divide-[#edf1ee]">
              {notifications.map((notification) => {
                const safeHref = notification.href?.startsWith("/") && !notification.href.startsWith("//")
                  ? notification.href
                  : null;
                const content = (
                  <>
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.readAt ? "bg-transparent" : "bg-[#0e7a5a]"}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{notification.title}</span>
                      <span className="mt-1 block whitespace-pre-wrap text-sm leading-5 text-[#52645c]">{notification.body}</span>
                    </span>
                    <time className="shrink-0 text-xs text-[#718078]" dateTime={notification.createdAt.toISOString()}>
                      {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(notification.createdAt)}
                    </time>
                  </>
                );

                return (
                  <li key={notification.id} className={notification.readAt ? "bg-white" : "bg-[#f8fbf9]"}>
                    {safeHref ? (
                      <Link href={safeHref} className="flex items-start gap-3 px-4 py-4 hover:bg-[#f3f8f5] sm:px-5">
                        {content}
                      </Link>
                    ) : (
                      <div className="flex items-start gap-3 px-4 py-4 sm:px-5">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 py-12 text-center text-sm text-[#718078]">You’re all caught up.</p>
          )}
        </section>
      </div>
    </main>
  );
}