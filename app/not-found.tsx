import Link from "next/link";
import { Unlink } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f3f6f4] px-5 text-[#12211c]">
      <section className="flex w-full max-w-[500px] flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-xl bg-[#e2f1e9] text-[#0e8062]">
          <Unlink size={23} strokeWidth={2} />
        </span>
        <h1 className="mt-4 text-[28px] font-bold leading-tight tracking-[-0.5px] sm:text-[34px]">
          We cannot find that page
        </h1>
        <p className="mt-4 text-[14px] leading-5 text-[#60716a]">
          The link may be old, or the listing may have been removed.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/advertiser/dashboard"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#0e8062] px-4 text-[13px] font-semibold !text-white transition-colors hover:bg-[#096a4d]"
          >
            Go to my overview
          </Link>
          <Link
            href="/advertiser/marketplace"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#d6e0da] bg-white px-4 text-[13px] font-semibold text-[#263d35] transition-colors hover:bg-[#f7faf8]"
          >
            Open marketplace
          </Link>
        </div>
      </section>
    </main>
  );
}
