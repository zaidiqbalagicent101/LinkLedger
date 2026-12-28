"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, LoaderCircle, X } from "lucide-react";
import { removeShortlistedService, setWebsiteShortlist } from "@/lib/shortlist-actions";

export function WebsiteShortlistButton({
  websiteId,
  serviceCount,
  savedCount,
  shortlistCount,
}: {
  websiteId: string;
  serviceCount: number;
  savedCount: number;
  shortlistCount: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(serviceCount > 0 && savedCount === serviceCount);
  const [message, setMessage] = useState<string>();
  const shortlistIsFull = shortlistCount >= 4;

  function toggleShortlist() {
    startTransition(async () => {
      setMessage(undefined);
      const nextSaved = !saved;
      const result = await setWebsiteShortlist(websiteId, nextSaved);
      if (!result.success) {
        setMessage(result.message ?? "Could not update your shortlist.");
        return;
      }
      setSaved(nextSaved);
      router.refresh();
    });
  }

  return (
    <div>
      {message && <p role="alert" className="mb-2 text-xs text-[#b42318]">{message}</p>}
      <button
        type="button"
        onClick={toggleShortlist}
        disabled={pending || serviceCount === 0 || (!saved && shortlistIsFull)}
        aria-pressed={saved}
        title={!saved && shortlistIsFull ? "Remove a service to make room" : undefined}
        className={`inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${saved ? "border-[#bfdfcf] bg-[#edf7f1] text-[#16734e] hover:bg-[#e2f2e9]" : "border-[#dce5df] bg-white text-[#53635b] hover:border-[#a9cbbb] hover:text-[#0e7a5a]"}`}
      >
        {pending ? <LoaderCircle size={15} className="animate-spin" /> : saved ? <Check size={15} /> : <Bookmark size={15} />}
        {pending ? "Saving…" : saved ? "Saved to shortlist" : shortlistIsFull ? "Shortlist full" : "Save to shortlist"}
      </button>
    </div>
  );
}

export function RemoveShortlistedServiceButton({ serviceId, compact = false }: { serviceId: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();

  function remove() {
    startTransition(async () => {
      setMessage(undefined);
      const result = await removeShortlistedService(serviceId);
      if (!result.success) {
        setMessage(result.message ?? "Could not remove this service.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div>
      {message && <p role="alert" className="mb-2 text-xs text-[#b42318]">{message}</p>}
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        aria-label="Remove from shortlist"
        title="Remove from shortlist"
        className={`grid place-items-center rounded-lg text-[#718078] transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-60 ${compact ? "size-7" : "size-10 border border-[#dfe7e2] hover:border-red-200"}`}
      >
        {pending ? <LoaderCircle size={15} className="animate-spin" /> : <X size={15} />}
      </button>
    </div>
  );
}
