"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Archive, Trash2, X } from "lucide-react";
import {
  archivePublisherServiceAction,
  setPublisherServiceActiveAction,
} from "@/lib/publisher-service-actions";

function PendingButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} type="submit" disabled={pending}>
      {children}
    </button>
  );
}

export function PublisherServiceControls({
  websiteId,
  serviceId,
  isActive,
  variant = "all",
}: {
  websiteId: string;
  serviceId: string;
  isActive: boolean;
  variant?: "all" | "status" | "archive";
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (!deleteOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDeleteOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [deleteOpen]);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {(variant === "all" || variant === "status") && (
          <form action={setPublisherServiceActiveAction}>
            <input type="hidden" name="websiteId" value={websiteId} />
            <input type="hidden" name="serviceId" value={serviceId} />
            <input type="hidden" name="active" value={String(!isActive)} />
            <PendingButton
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#badcca] bg-[#edf7f1] px-4 text-[12px] font-semibold text-[#0e7a5a] transition-colors hover:border-[#91baa7] hover:bg-[#e2f1e8] disabled:cursor-wait disabled:opacity-60"
            >
              {isActive ? "Pause" : "Resume"}
            </PendingButton>
          </form>
        )}

        {(variant === "all" || variant === "archive") && (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#e5c9c3] bg-[#fffafa] px-4 text-[12px] font-semibold text-[#a33d31] transition-colors hover:border-[#d79e94] hover:bg-[#fff1ef]"
          >
            <Trash2 size={15} />
            Delete service
          </button>
        )}
      </div>

      {deleteOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#09251d]/45 px-4 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDeleteOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-service-title"
            aria-describedby="delete-service-description"
            className="w-full max-w-[440px] rounded-2xl border border-[#e2e8e4] bg-white p-6 shadow-[0_24px_80px_rgba(9,37,29,0.22)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#fff0ed] text-[#b54a3a]">
                <Archive size={20} />
              </div>
              <button
                type="button"
                aria-label="Close delete confirmation"
                onClick={() => setDeleteOpen(false)}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-[#687870] transition-colors hover:bg-[#f1f5f2] hover:text-[#263e35]"
              >
                <X size={18} />
              </button>
            </div>

            <h2 id="delete-service-title" className="mt-5 text-[19px] font-bold tracking-tight text-[#12211c]">
              Delete this service?
            </h2>
            <p id="delete-service-description" className="mt-2 text-[13px] leading-6 text-[#64766e]">
              It will be removed from active listings and cannot accept new orders. Existing orders and historical references will remain unchanged.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#d6e0da] bg-white px-4 text-[13px] font-semibold text-[#40574d] transition-colors hover:bg-[#f3f7f4]"
              >
                Keep service
              </button>

              <form action={archivePublisherServiceAction}>
                <input type="hidden" name="websiteId" value={websiteId} />
                <input type="hidden" name="serviceId" value={serviceId} />
                <PendingButton className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#b84d40] bg-[#b84d40] px-4 text-[13px] font-semibold text-white transition-colors hover:border-[#994035] hover:bg-[#994035] disabled:cursor-wait disabled:opacity-60 sm:w-auto">
                  <Trash2 size={15} />
                  Yes, delete service
                </PendingButton>
              </form>
            </div>
          </section>
        </div>
      )}
    </>
  );
}