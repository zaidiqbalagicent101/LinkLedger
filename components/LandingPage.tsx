
"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import {
  Check,
  Megaphone,
  PenLine,
  Globe2,
  Search,
  ShoppingCart,
  BadgeCheck,
  ArrowRight,
} from "lucide-react";

const font = Inter({
  subsets: ["latin"],
  display: "swap",
});

const GlobalReachGlobe = dynamic(
  () => import("@/components/GlobalReachGlobe"),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto h-[390px] w-full max-w-[620px] animate-pulse rounded-full bg-[#e5f1ea] sm:h-[470px] lg:h-[520px]" />
    ),
  }
);

const listings = [
  { name: "Stackline", niche: "Tech & SaaS", dr: 81, traffic: "520K", price: "$690" },
  { name: "Northwind Review", niche: "Business & finance", dr: 72, traffic: "340K", price: "$420" },
  { name: "Fieldnotes Daily", niche: "Lifestyle", dr: 64, traffic: "180K", price: "$260" },
];

const steps = [
  {
    title: "Browse",
    text: "Compare publishers by niche, domain rating, traffic and price.",
    icon: Search,
  },
  {
    title: "Order",
    text: "Send your brief or article and pay securely through LinkLedger.",
    icon: ShoppingCart,
  },
  {
    title: "Go live",
    text: "Approve the post, then track your link after it is published.",
    icon: BadgeCheck,
  },
];

const primaryButtonStyles =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-transparent bg-[#0e7a5a] px-5 text-[14px] font-semibold !text-white transition-colors duration-200 hover:bg-[#0a6149] hover:!text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#0e7a5a]";

const secondaryButtonStyles =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d5dfd9] bg-white px-5 text-[14px] font-semibold text-[#12211c] transition-colors duration-200 hover:border-[#0e7a5a] hover:text-[#0e7a5a]";

const cardStyles =
  "rounded-[20px] border border-[#e1e8e3] bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#bdd8c9] hover:shadow-[0_12px_30px_-18px_rgba(14,122,90,0.22)]";

function BrandLogo() {
  return (
    <Link
      href="/"
      aria-label="LinkLedger home"
      className="inline-flex items-center gap-2.5 text-[18px] font-bold tracking-tight"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-[#0e7a5a] text-[17px] font-bold text-white">
        L
      </span>
      LinkLedger
    </Link>
  );
}

function IconBox({ children }: { children: ReactNode }) {
  return (
    <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e7f2ec] text-[#0e7a5a]">
      {children}
    </div>
  );
}

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-start gap-2.5 text-[14px] leading-[1.6] text-[#35473d]"
        >
          <Check
            size={17}
            strokeWidth={2}
            className="mt-0.5 shrink-0 text-[#0e7a5a]"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default function LandingPage() {
  return (
    <main
      className={`${font.className} min-h-screen bg-[#f2f8f4] text-[#12211c] antialiased`}
    >
      {/* Header */}
      <header>
        <div className="mx-auto flex h-[84px] w-[calc(100%-40px)] max-w-[1120px] items-center justify-between">
          <BrandLogo />

          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d5dfd9] bg-white px-5 text-[14px] font-semibold text-[#24362d] transition-colors hover:border-[#0e7a5a] hover:text-[#0e7a5a]"
          >
            Log In
          </Link>
        </div>
      </header>

      {/* Hero and role selection */}
      <section className="px-5 pb-20 pt-[105px] max-[720px]:pb-14 max-[720px]:pt-14">
        <div className="mx-auto w-full max-w-[1040px]">

          <div className="text-center">
            <h1 className="mx-auto max-w-[760px] text-[46px] leading-[1.12] font-bold tracking-[-1.6px] max-[760px]:text-[40px] max-[480px]:text-[33px]">
              Guest posts and sponsored content, ordered in one place.
            </h1>

            <p className="mx-auto mt-4 max-w-[590px] text-[16px] leading-relaxed text-[#617169]">
              A marketplace where advertisers buy placements on independent
              sites and publishers get paid for them.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-[910px] grid-cols-2 gap-5 max-[720px]:grid-cols-1">

            {/* Advertiser card */}
            <div className={`${cardStyles} flex flex-col p-7 max-[480px]:p-5`}>
              <IconBox>
                <Megaphone size={24} strokeWidth={1.8} />
              </IconBox>

              <h2 className="mt-5 text-[21px] font-bold tracking-tight">
                I want to buy placements
              </h2>

              <p className="mt-2 text-[14px] text-[#52645a]">
                For brands, agencies and SEO teams.
              </p>

              <div className="my-6 flex-1">
                <FeatureList
                  items={[
                    "Search approved websites by niche, traffic and price",
                    "Send a brief and pay in one checkout",
                    "Approve the draft before it goes live",
                  ]}
                />
              </div>

              <Link
                href="/register/advertiser"
                className={`${primaryButtonStyles} w-full`}
              >
                Sign up as an advertiser
              </Link>
            </div>

            {/* Publisher card */}
            <div className={`${cardStyles} flex flex-col p-7 max-[480px]:p-5`}>
              <IconBox>
                <PenLine size={24} strokeWidth={1.8} />
              </IconBox>

              <h2 className="mt-5 text-[21px] font-bold tracking-tight">
                I run a website
              </h2>

              <p className="mt-2 text-[14px] text-[#52645a]">
                For publishers, editors and site owners.
              </p>

              <div className="my-6 flex-1">
                <FeatureList
                  items={[
                    "List your websites and set your own prices",
                    "Accept, negotiate or decline any request",
                    "Withdraw earnings to your bank account",
                  ]}
                />
              </div>

              <Link
                href="/register/publisher"
                className={`${primaryButtonStyles} w-full`}
              >
                Sign up as a publisher
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* Publisher marketplace preview */}
      {/* <section className="border-y border-[#e3ebe5] bg-white px-5 py-20 max-[720px]:py-14">
        <div className="mx-auto w-full max-w-[1040px]">

          <div className="text-center">
            <p className="text-[12px] font-bold uppercase tracking-[0.17em] text-[#0e7a5a]">
              Explore the marketplace
            </p>

            <h2 className="mt-3 text-[36px] font-bold tracking-tight max-[480px]:text-[29px]">
              Find the right publishing partners
            </h2>

            <p className="mx-auto mt-3 max-w-[550px] text-[15px] leading-relaxed text-[#6b7c73]">
              Compare publishing opportunities, website metrics and pricing
              in one place.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-[780px] overflow-hidden rounded-2xl border border-[#e1e8e3] bg-white shadow-[0_15px_40px_-28px_rgba(18,33,28,0.25)]">

            <div className="flex items-center justify-between border-b border-[#e8eee9] px-5 py-4">
              <div>
                <h3 className="text-[15px] font-bold">
                  Publisher listings
                </h3>
                <p className="mt-1 text-[12px] text-[#78877f]">
                  Example publishing opportunities
                </p>
              </div>

              <span className="rounded-full bg-[#e7f2ec] px-3 py-1.5 text-[11px] font-semibold text-[#0e7a5a]">
                Sample data
              </span>
            </div>

            <div className="grid grid-cols-[minmax(0,2fr)_0.6fr_1fr_0.7fr] items-center gap-3 bg-[#f6f9f7] px-5 py-3 text-[12px] font-semibold text-[#687970] max-[600px]:grid-cols-[minmax(0,2fr)_0.6fr_0.8fr]">
              <span>Publisher</span>
              <span>DR</span>
              <span className="max-[600px]:hidden">Traffic / mo</span>
              <span className="text-right">Price</span>
            </div>

            {listings.map((listing) => (
              <div
                key={listing.name}
                className="grid grid-cols-[minmax(0,2fr)_0.6fr_1fr_0.7fr] items-center gap-3 border-t border-[#edf1ee] px-5 py-4 text-[14px] transition-colors hover:bg-[#f9fcfa] max-[600px]:grid-cols-[minmax(0,2fr)_0.6fr_0.8fr]"
              >
                <span className="min-w-0">
                  <b className="block truncate font-semibold">
                    {listing.name}
                  </b>
                  <small className="text-[12px] text-[#7a8981]">
                    {listing.niche}
                  </small>
                </span>

                <span>{listing.dr}</span>

                <span className="text-[#52645a] max-[600px]:hidden">
                  {listing.traffic}
                </span>

                <span className="text-right font-bold text-[#0e7a5a]">
                  {listing.price}
                </span>
              </div>
            ))}
          </div>

        </div>
      </section> */}

      {/* Global reach */}
      {/* <section className="overflow-hidden px-5 py-20 text-center max-[720px]:py-14">
        <div className="mx-auto w-full max-w-[1040px]">

          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#e7f2ec] text-[#0e7a5a]">
            <Globe2 size={24} />
          </div>

          <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.18em] text-[#0e7a5a]">
            Connecting publishers worldwide
          </p>

          <h2 className="mt-3 text-[42px] leading-[1.12] font-bold tracking-[-1.3px] max-[480px]:text-[31px]">
            Build Connections Across Borders
          </h2>

          <p className="mx-auto mt-5 max-w-[620px] text-[16px] leading-[1.8] text-[#6b7c73]">
            Discover publishing opportunities across global markets. Connect
            with relevant publishers, reach new audiences, and grow your
            brand through quality content partnerships.
          </p>

          <GlobalReachGlobe />

        </div>
      </section> */}

      {/* How it works */}
      {/* <section
        id="how-it-works"
        className="border-y border-[#e3ebe5] bg-white px-5 py-20 max-[720px]:py-14"
      >
        <div className="mx-auto w-full max-w-[1040px]">

          <div className="text-center">
            <p className="text-[12px] font-bold uppercase tracking-[0.17em] text-[#0e7a5a]">
              Simple process
            </p>

            <h2 className="mt-3 text-[36px] font-bold tracking-tight max-[480px]:text-[29px]">
              How it works
            </h2>
          </div>

          <div className="mt-11 grid grid-cols-3 gap-5 max-[720px]:grid-cols-1">

            {steps.map((step, index) => {
              const StepIcon = step.icon;

              return (
                <div
                  key={step.title}
                  className={`${cardStyles} p-6`}
                >
                  <div className="flex items-center justify-between">
                    <IconBox>
                      <StepIcon size={23} strokeWidth={1.8} />
                    </IconBox>

                    <span className="text-[13px] font-bold text-[#a0afa6]">
                      0{index + 1}
                    </span>
                  </div>

                  <h3 className="mt-5 text-[19px] font-bold">
                    {step.title}
                  </h3>

                  <p className="mt-2 text-[14px] leading-[1.8] text-[#6b7c73]">
                    {step.text}
                  </p>
                </div>
              );
            })}

          </div>
        </div>
      </section> */}

      {/* Final CTA */}
      {/* <section className="px-5 py-20 max-[720px]:py-14">
        <div className="mx-auto max-w-[1040px] rounded-[20px] border border-[#dce9e1] bg-[#e8f3ed] px-8 py-12 text-center max-[480px]:px-5">

          <h2 className="text-[31px] font-bold tracking-tight max-[480px]:text-[26px]">
            Ready to get started?
          </h2>

          <p className="mx-auto mt-3 max-w-[470px] text-[15px] leading-relaxed text-[#617169]">
            Join LinkLedger and make content partnerships easier to manage.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3 max-[480px]:flex-col">
            <Link
              href="/register/advertiser"
              className={primaryButtonStyles}
            >
              Join as advertiser
              <ArrowRight size={16} />
            </Link>

            <Link
              href="/register/publisher"
              className={secondaryButtonStyles}
            >
              Join as publisher
            </Link>
          </div>

        </div>
      </section> */}

     
{/* Footer */}
<footer className="border-t border-[#dfe9e2] bg-white">
  <div className="mx-auto w-full max-w-[1120px] px-5">

    <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">

      {/* Brand */}
      <div>
        <BrandLogo />

        <p className="mt-4 max-w-[260px] text-[14px] leading-[1.8] text-[#718078]">
          Making content partnerships simpler for advertisers and publishers
          around the world.
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#eaf4ee] px-3 py-1.5 text-[12px] font-medium text-[#0e7a5a]">
          <span className="size-2 rounded-full bg-[#0e7a5a]" />
          Built for better partnerships
        </div>
      </div>

      {/* Platform */}
      <div>
        <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#25372d]">
          Platform
        </h3>

        <ul className="mt-5 space-y-3">
          <li>
            <a href="#how-it-works" className="text-[14px] text-[#718078] transition-colors hover:text-[#0e7a5a]">
              How it works
            </a>
          </li>
          <li>
            <a href="#marketplace" className="text-[14px] text-[#718078] transition-colors hover:text-[#0e7a5a]">
              Marketplace
            </a>
          </li>
          <li>
            <Link href="/register/advertiser" className="text-[14px] text-[#718078] transition-colors hover:text-[#0e7a5a]">
              Find publishers
            </Link>
          </li>
          <li>
            <Link href="/register/publisher" className="text-[14px] text-[#718078] transition-colors hover:text-[#0e7a5a]">
              List your website
            </Link>
          </li>
        </ul>
      </div>

      {/* Get started */}
      <div>
        <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#25372d]">
          Get started
        </h3>

        <ul className="mt-5 space-y-3">
          <li>
            <Link href="/register/advertiser" className="text-[14px] text-[#718078] transition-colors hover:text-[#0e7a5a]">
              Join as advertiser
            </Link>
          </li>
          <li>
            <Link href="/register/publisher" className="text-[14px] text-[#718078] transition-colors hover:text-[#0e7a5a]">
              Join as publisher
            </Link>
          </li>
          <li>
            <Link href="/login" className="text-[14px] text-[#718078] transition-colors hover:text-[#0e7a5a]">
              Log in to your account
            </Link>
          </li>
        </ul>
      </div>

      {/* Account CTA */}
      <div>
        <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#25372d]">
          Your next partnership
        </h3>

        <p className="mt-5 text-[14px] leading-[1.8] text-[#718078]">
          Start discovering opportunities and growing through content
          partnerships.
        </p>

        <Link
          href="/register/advertiser"
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0e7a5a] px-4 text-[13px] font-semibold !text-white transition-colors hover:bg-[#0a6149] hover:!text-white"
        >
          Get started
          <ArrowRight size={15} />
        </Link>
      </div>

    </div>

    {/* Bottom bar */}
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#edf1ee] py-5">

      <p className="text-[12px] text-[#87948d]">
        © {new Date().getFullYear()} LinkLedger. All rights reserved.
      </p>

      <div className="flex flex-wrap items-center gap-5">
        <Link
          href="/login"
          className="text-[12px] font-medium text-[#718078] transition-colors hover:text-[#0e7a5a]"
        >
          Account
        </Link>

        <a
          href="#top"
          className="inline-flex items-center gap-2 rounded-lg border border-[#e1e8e3] px-3 py-2 text-[12px] font-semibold text-[#52645a] transition-all hover:border-[#0e7a5a] hover:text-[#0e7a5a]"
        >
          Back to top
          <span aria-hidden="true">↑</span>
        </a>
      </div>

    </div>

  </div>
</footer>
        
    </main>
  );
}
