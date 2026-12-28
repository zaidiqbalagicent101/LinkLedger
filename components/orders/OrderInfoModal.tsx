"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, X } from "lucide-react";

export function OrderInfoModal({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-controls={titleId}
        onClick={() => setIsOpen(true)}
        className="inline-flex min-h-10 items-center gap-1.5 text-left text-[13px] font-semibold text-[#286d5d] underline decoration-[#9dbcae] underline-offset-4 transition-colors hover:text-[#0a6149] hover:decoration-[#0a6149]"
      >
        {title}
        <ArrowUpRight size={14} />
      </button>
      <dialog
        ref={dialogRef}
        id={titleId}
        aria-label={title}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-xl border border-[#dfe7e2] bg-white p-0 text-[#12211c] shadow-2xl backdrop:bg-[#12211c]/45"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <header className="flex shrink-0 justify-end border-b border-[#e7ece9] px-5 py-3 sm:px-6">
            <button
              type="button"
              aria-label={`Close ${title}`}
              onClick={() => dialogRef.current?.close()}
              className="grid size-9 shrink-0 place-items-center rounded-lg text-[#53645c] transition-colors hover:bg-[#f1f6f3] hover:text-[#18372d]"
            >
              <X size={18} />
            </button>
          </header>
          <div className="min-h-0 overflow-y-auto px-5 py-4 sm:px-6">
            <div className="[&>section]:!rounded-none [&>section]:!border-0 [&>section]:!bg-transparent [&>section]:!p-0">
              {children}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
