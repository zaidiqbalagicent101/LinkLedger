import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, Globe2, ShieldCheck } from "lucide-react";
import { PublisherWebsiteForm } from "@/components/publisher/PublisherWebsiteForm";
import { requirePublisherProfile } from "@/lib/auth";

export default async function AddPublisherWebsitePage() {
  await connection();
  await requirePublisherProfile();

  return (
    <main className="h-full w-full overflow-y-auto bg-[#f3f7f4] text-[#12211c] antialiased">
      <section className="w-full border-b border-[#e0e7e3] bg-white px-5 py-6 sm:px-8 lg:px-12 lg:py-8 2xl:px-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#0e7a5a]">
              Publisher workspace
            </p>

            <h1 className="mt-2 text-[30px] font-bold tracking-[-1px] text-[#12211c] sm:text-[40px]">
              Add website
            </h1>

            <p className="mt-2 max-w-[620px] text-[13px] leading-6 text-[#718078]">
              Submit your publication and provide the details advertisers need to
              evaluate it.
            </p>
          </div>

          <Link
            href="/publisher/websites"
            className="inline-flex h-10 items-center gap-2 self-start rounded-xl border border-[#dcebe2] bg-[#f7faf8] px-4 text-[13px] font-semibold text-[#28634d] hover:bg-[#edf6f1]"
          >
            <ArrowLeft size={15} /> Back to websites
          </Link>
        </div>
      </section>

      <section className="w-full px-5 pb-14 pt-8 sm:px-8 lg:px-12 lg:pt-10 2xl:px-16">
        <div className="mx-auto w-full">
          <div className="flex items-start gap-4 rounded-2xl border border-[#dcebe2] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(18,33,28,0.35)] sm:p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf6f0] text-[#0e7a5a]">
              <ShieldCheck size={21} />
            </span>

            <div className="min-w-0">
              <h2 className="text-[14px] font-bold text-[#203d33]">
                Website review process
              </h2>

              <p className="mt-1 text-[12px] leading-6 text-[#718078] sm:text-[13px]">
                New websites are marked as pending until an administrator reviews
                and approves them. Once approved, advertisers can discover and
                purchase your services.
              </p>
            </div>
          </div>

          <div className="mt-6 w-full overflow-hidden rounded-2xl border border-[#e0e7e3] bg-white shadow-[0_10px_30px_-24px_rgba(18,33,28,0.4)]">
            <div className="border-b border-[#edf0ee] px-5 py-6 sm:px-8 sm:py-7 lg:px-10">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dcebe2] bg-[#f0f7f3] text-[#0e7a5a]">
                  <Globe2 size={20} />
                </span>

                <div>
                  <h2 className="text-[20px] font-bold tracking-[-0.5px] text-[#12211c] sm:text-[23px]">
                    Website information
                  </h2>

                  <p className="mt-1 text-[12px] text-[#82918b] sm:text-[13px]">
                    Enter your publication details below.
                  </p>
                </div>
              </div>
            </div>

            <div className="w-full p-5 sm:p-8 lg:p-10 xl:p-12">
              <PublisherWebsiteForm />
            </div>
          </div>

          <Link
            href="/publisher/websites"
            className="group mt-7 inline-flex items-center gap-2 rounded-lg text-[13px] font-bold text-[#5f6f69] transition-colors hover:text-[#0e7a5a]"
          >
            <ArrowLeft
              size={15}
              className="transition-transform duration-200 group-hover:-translate-x-1"
            />{" "}
            Back to my websites
          </Link>

          <footer className="mt-12 flex flex-col gap-2 border-t border-[#e0e7e3] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-5 text-[#82918b]">
              © 2026 LinkLedger. All rights reserved.
            </p>

            <Link
              href="/publisher/websites"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#82918b] transition-colors hover:text-[#0e7a5a]"
            >
              My websites <ArrowRight size={13} />
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
