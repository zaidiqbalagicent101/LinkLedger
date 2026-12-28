"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Bell, Send, ShoppingCart } from "lucide-react";
import { sendOrderMessage } from "@/lib/order-message-actions";

type InboxConversation = {
  id: string;
  orderCode: string;
  websiteName: string;
  title: string;
  statusLabel: string;
  dueDate: string;
  lastMessage: string;
  lastMessageAt: string | null;
};

type InboxMessage = {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: "ADVERTISER" | "PUBLISHER" | "ADMIN";
  body: string;
  createdAt: string;
};

export function OrderMessagesInbox({
  role,
  userId,
  conversations,
  activeOrderId,
  messages,
}: {
  role: "ADVERTISER" | "PUBLISHER";
  userId: string;
  conversations: InboxConversation[];
  activeOrderId: string | null;
  messages: InboxMessage[];
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const activeConversation = conversations.find((conversation) => conversation.id === activeOrderId) ?? null;
  const basePath = role === "ADVERTISER" ? "/advertiser/messages" : "/publisher/messages";

  function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeConversation || !body.trim()) return;

    startTransition(async () => {
      setError(undefined);
      const result = await sendOrderMessage(activeConversation.id, body);
      if (!result.success) {
        setError(result.message ?? "Message could not be sent.");
        return;
      }
      setBody("");
      router.refresh();
    });
  }

  return (
    <main className="min-h-full bg-[#f3f6f4] px-4 py-5 text-[#12211c] sm:px-6 lg:px-8">
      <header className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-[25px] font-bold leading-tight">Messages</h1>
        <div className="flex items-center gap-2">
          {role === "ADVERTISER" && (
            <Link href="/advertiser/cart" aria-label="Shopping cart" title="Shopping cart" className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] hover:bg-[#f7faf8]">
              <ShoppingCart size={17} />
            </Link>
          )}
          <Link href={role === "ADVERTISER" ? "/advertiser/notifications" : "/publisher/requests"} aria-label="Notifications" title="Notifications" className="grid size-10 place-items-center rounded-xl border border-[#d8e2dc] bg-white text-[#415b50] hover:bg-[#f7faf8]">
            <Bell size={17} />
          </Link>
        </div>
      </header>

      <section className="grid min-h-[500px] overflow-hidden rounded-xl border border-[#dfe7e2] bg-white lg:h-[calc(100dvh-150px)] lg:min-h-[500px] lg:grid-cols-[270px_minmax(0,1fr)]" aria-label="Order conversations">
        <nav className="border-b border-[#e7ece9] lg:overflow-y-auto lg:border-b-0 lg:border-r" aria-label="Conversations">
          {conversations.length > 0 ? (
            <ul className="divide-y divide-[#edf1ee]">
              {conversations.map((conversation) => {
                const selected = conversation.id === activeConversation?.id;
                const initials = conversation.websiteName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
                return (
                  <li key={conversation.id}>
                    <Link
                      href={`${basePath}?orderId=${conversation.id}`}
                      aria-current={selected ? "page" : undefined}
                      className={`flex min-h-[88px] items-start gap-3 px-4 py-3.5 transition-colors ${selected ? "bg-[#edf6f1]" : "hover:bg-[#f8faf8]"}`}
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#dcefe5] text-[12px] font-bold text-[#0e7051]">{initials || "LL"}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[12px] font-bold text-[#20372d]">{conversation.websiteName}</span>
                          <span className="shrink-0 text-[10px] text-[#718078]">{conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleDateString("en", { day: "numeric", month: "short" }) : "Order"}</span>
                        </span>
                        <span className="mt-1 block truncate text-[11px] leading-4 text-[#53665d]">{conversation.lastMessage || conversation.title}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex min-h-[180px] items-center justify-center px-5 text-center lg:min-h-full">
              <p className="text-[12px] leading-5 text-[#718078]">Order conversations will appear here.</p>
            </div>
          )}
        </nav>

        {activeConversation ? (
          <section className="flex min-h-[420px] min-w-0 flex-col" aria-label={`Conversation with ${activeConversation.websiteName}`}>
            <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#e7ece9] px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <h2 className="truncate text-[14px] font-bold text-[#172a24]">{activeConversation.title}</h2>
                <p className="mt-0.5 text-[11px] text-[#718078]">Order {activeConversation.orderCode}, due {activeConversation.dueDate}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-full bg-[#e7efff] px-2.5 py-1 text-[10px] font-semibold text-[#315fb1]">{activeConversation.statusLabel}</span>
                <Link href={`${role === "ADVERTISER" ? "/advertiser" : "/publisher"}/orders/${activeConversation.id}`} className="inline-flex h-9 items-center rounded-lg border border-[#d8e2dc] bg-white px-3 text-[11px] font-semibold text-[#263d35] hover:bg-[#f7faf8]">View order</Link>
              </div>
            </header>

            <div className="min-h-[270px] flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5" aria-live="polite">
              {messages.length > 0 ? messages.map((message) => {
                const isMine = message.senderId === userId;
                return (
                  <article key={message.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                    <p className={`max-w-[min(82%,620px)] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[12px] leading-5 ${isMine ? "rounded-br-md bg-[#0e8062] text-white" : "rounded-bl-md bg-[#edf4f0] text-[#243a31]"}`}>
                      {message.body}
                    </p>
                    <p className="mt-1 text-[10px] text-[#718078]">
                      {isMine ? "You" : message.senderName}, {new Date(message.createdAt).toLocaleString("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </article>
                );
              }) : (
                <div className="flex h-full min-h-[230px] items-center justify-center text-center">
                  <p className="text-[12px] text-[#718078]">No messages yet. Send a message to start the conversation.</p>
                </div>
              )}
            </div>

            <form onSubmit={submitMessage} className="flex shrink-0 items-center gap-2 border-t border-[#e7ece9] p-3.5 sm:px-5 sm:py-3">
              <label className="sr-only" htmlFor="order-message-input">Write a message</label>
              <input
                id="order-message-input"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={5000}
                placeholder="Write a message"
                disabled={pending}
                className="h-11 min-w-0 flex-1 rounded-lg border border-[#d5ded8] px-3 text-[12px] outline-none placeholder:text-[#89958e] focus:border-[#0e7a5a] focus:ring-2 focus:ring-[#0e7a5a]/10"
              />
              <button type="submit" disabled={pending || !body.trim()} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[#0e8062] px-4 text-[12px] font-bold text-white hover:bg-[#096a4d] disabled:cursor-not-allowed disabled:opacity-55">
                <Send size={14} />
                <span className="hidden sm:inline">{pending ? "Sending…" : "Send"}</span>
              </button>
            </form>
            {error && <p className="px-5 pb-3 text-[11px] text-red-700" role="alert">{error}</p>}
          </section>
        ) : (
          <section className="flex min-h-[300px] items-center justify-center px-5 text-center">
            <p className="text-[13px] text-[#718078]">Select an order conversation to read and send messages.</p>
          </section>
        )}
      </section>
    </main>
  );
}
