"use client";

import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { saveGoogleSearchConsoleConsentAction } from "@/lib/publisher-actions";

export function SearchConsoleConsentForm({ children }: { children: ReactNode }) {
  return (
    <form
      action={saveGoogleSearchConsoleConsentAction}
      className="overflow-hidden rounded-[24px] border border-[#dde7e1] bg-white shadow-[0_20px_60px_-40px_rgba(18,55,40,0.35)]"
    >
      {children}
    </form>
  );
}

export function SearchConsoleSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-11 min-w-[210px] items-center justify-center gap-2 rounded-xl bg-[#0e7a5a] px-5 text-sm font-bold text-white hover:bg-[#0a6149] disabled:cursor-wait disabled:opacity-80"
    >
      {pending ? (
        <>
          <LoaderCircle className="animate-spin" size={17} />
          Saving consent...
        </>
      ) : (
        "Save consent and continue"
      )}
    </button>
  );
}
