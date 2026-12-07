"use client";

import Link from "next/link";
import {
  ChevronDown,
  Globe2,
  Inbox,
  LogOut,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/lib/auth-actions";

const menuItems = [
  { href: "/publisher/websites", label: "My websites", icon: Globe2 },
  { href: "/publisher/orders", label: "Incoming orders", icon: Inbox },
  { href: "/publisher/onboarding", label: "Edit profile", icon: UserRound },
];

export function PublisherAccountMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={menuRef} className="relative z-50">
      {/* Account trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={`group flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border bg-white py-1 pl-1 pr-3.5 text-sm font-semibold text-[#12211c] shadow-[0_2px_8px_rgba(18,33,28,0.03)] transition-all duration-200 hover:border-[#b8d9cb] hover:shadow-[0_4px_12px_rgba(14,122,90,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7a5a] ${
          isOpen
            ? "border-[#0e7a5a] shadow-[0_4px_12px_rgba(14,122,90,0.08)]"
            : "border-[#e0e7e3]"
        }`}
      >
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-[#0e7a5a] to-[#0a6149] text-[13px] font-bold text-white shadow-sm"
        >
          P
        </span>

        <span>Publisher</span>

        <ChevronDown
          size={16}
          className={`shrink-0 text-[#718078] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#0e7a5a]" : ""
          }`}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2.5 w-64 origin-top-right overflow-hidden rounded-2xl border border-[#e0e7e3] bg-white p-2 shadow-[0_24px_48px_-20px_rgba(18,33,28,0.3)] animate-in fade-in slide-in-from-top-2 duration-150"
        >
          {/* Menu heading */}
          <div className="px-3 pb-2.5 pt-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#82918b]">
              Account menu
            </p>
            <p className="mt-1 text-sm font-semibold text-[#12211c]">
              Publisher workspace
            </p>
          </div>

          <div className="mb-1.5 border-t border-[#eef2f0]" />

          {/* Navigation items */}
          <div className="space-y-0.5">
            {menuItems.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#203d33] transition-colors duration-150 hover:bg-[#f0f7f3] focus-visible:bg-[#f0f7f3] focus-visible:outline-2 focus-visible:outline-[#0e7a5a]"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eaf6f0] text-[#0e7a5a] transition-all duration-150 group-hover:bg-[#0e7a5a] group-hover:text-white">
                  <Icon size={17} strokeWidth={1.8} />
                </span>

                <span className="flex-1">{label}</span>
              </Link>
            ))}
          </div>

          {/* Logout */}
          <div className="my-2 border-t border-[#eef2f0]" />

          <form action={logoutAction}>
            <button
              className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#a33b33] transition-colors duration-150 hover:bg-[#fff3f1] focus-visible:bg-[#fff3f1] focus-visible:outline-2 focus-visible:outline-[#9b2c25]"
              type="submit"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fdeceb] text-[#a33b33] transition-colors group-hover:bg-[#fbdedb]">
                <LogOut size={17} strokeWidth={1.8} />
              </span>

              Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}