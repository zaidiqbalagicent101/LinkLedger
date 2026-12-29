"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bookmark,
  ClipboardList,
  CreditCard,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareText,
  Search,
  Settings,
  ShoppingCart,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AuthenticatedUser } from "@/lib/auth";
import { logoutAction } from "@/lib/auth-actions";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a]";

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

type AdvertiserSidebarProps = {
  user: AuthenticatedUser;
  cartCount?: number;
  shortlistCount?: number;
  children: React.ReactNode;
};

function SidebarContent({
  user,
  cartCount,
  shortlistCount,
  onNavigate,
}: Omit<AdvertiserSidebarProps, "children"> & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const nav: { href: string; label: string; icon: LucideIcon; badge?: number }[] = [
    { href: "/advertiser/dashboard", label: "Overview", icon: BarChart3 },
    { href: "/advertiser/marketplace", label: "Marketplace", icon: Search },
    { href: "/advertiser/shortlist", label: "Shortlist", icon: Bookmark, badge: shortlistCount },
    { href: "/advertiser/requests", label: "Requests", icon: MessageSquareText },
    { href: "/advertiser/orders", label: "Orders", icon: ClipboardList },
    { href: "/advertiser/messages", label: "Messages", icon: MessageSquare },
    { href: "/advertiser/billing", label: "Billing", icon: CreditCard },
    { href: "/advertiser/cart", label: "Cart", icon: ShoppingCart, badge: cartCount },
    { href: "/advertiser/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-full flex-col">
      <Link
        href="/"
        aria-label="LinkLedger home"
        onClick={onNavigate}
        className={`flex items-center gap-2.5 px-5 py-5 ${focusRing}`}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0e7a5a] text-lg font-bold text-white">L</span>
        <span>
          <span className="block text-[17px] font-extrabold leading-tight tracking-[-0.5px] text-[#12211c]">LinkLedger</span>
          <span className="block text-[11px] font-semibold leading-tight text-[#718078]">Advertiser</span>
        </span>
      </Link>

      <nav aria-label="Advertiser navigation" className="mt-2 flex-1 space-y-1 overflow-y-auto px-4">
        {nav.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${focusRing} ${
                active ? "bg-[#e3f1ea] text-[#0a6149]" : "text-[#2b3f37] hover:bg-[#f3f8f5]"
              }`}
            >
              <item.icon size={17} className={active ? "text-[#0e7a5a]" : "text-[#52645d]"} />
              <span className="flex-1">{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#dcefe5] px-1.5 text-[11px] font-bold text-[#0a6149]">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mx-4 flex items-center gap-3 border-t border-[#e7ece9] py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0e7a5a] text-xs font-bold text-white">
          {getInitials(user.fullName)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-bold text-[#12211c]">{user.fullName}</span>
          <span className="block truncate text-[11px] text-[#718078]">{user.email}</span>
        </span>
        <form action={logoutAction}>
          <button type="submit" title="Sign out" aria-label="Sign out" className={`grid h-9 w-9 place-items-center rounded-lg text-[#52645d] hover:bg-[#f3f8f5] ${focusRing}`}>
            <LogOut size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdvertiserSidebar(props: AdvertiserSidebarProps) {
  const [navOpen, setNavOpen] = useState(false);
  const closeNav = useCallback(() => setNavOpen(false), []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && closeNav();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [navOpen, closeNav]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f3f7f4] text-[#12211c]">
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-[#e0e7e3] bg-white lg:block">
        <SidebarContent {...props} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between border-b border-[#e0e7e3] bg-white/95 px-4 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setNavOpen(true)} aria-label="Open menu" aria-expanded={navOpen} className={`grid h-10 w-10 place-items-center rounded-xl border border-[#e0e7e3] text-[#203d33] ${focusRing}`}>
              <Menu size={20} />
            </button>
            <Link href="/" aria-label="LinkLedger home" className={`flex items-center gap-2 ${focusRing}`}>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0e7a5a] font-bold text-white">L</span>
              <span className="text-base font-extrabold tracking-[-0.5px]">LinkLedger</span>
            </Link>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0e7a5a] text-xs font-bold text-white">
            {getInitials(props.user.fullName)}
          </span>
        </header>

        {navOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Advertiser menu">
            <button type="button" aria-label="Close menu" onClick={closeNav} className="absolute inset-0 bg-[#08241c]/40 backdrop-blur-[2px]" />
            <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-white shadow-2xl">
              <button type="button" onClick={closeNav} aria-label="Close menu" className={`absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-lg text-[#52645d] hover:bg-[#f3f8f5] ${focusRing}`}>
                <X size={18} />
              </button>
              <SidebarContent {...props} onNavigate={closeNav} />
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 overflow-y-auto">{props.children}</main>
      </div>
    </div>
  );
}
