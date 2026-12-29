import Link from "next/link";
import { ArrowUpRight, ChartNoAxesCombined, Globe2, PenLine } from "lucide-react";

type AuthShellProps = {
  children: React.ReactNode;
  role?: "advertiser" | "publisher" | "login";
};

const copy = {
  advertiser: {
    eyebrow: "For advertisers",
    title: "Find the right publishers for every campaign.",
    text: "Compare websites, choose placements and keep every order in one place.",
    stat: "Marketplace access for every campaign",
    icon: ChartNoAxesCombined,
  },
  publisher: {
    eyebrow: "For publishers",
    title: "Make your editorial work count.",
    text: "Meet brands that value your voice, your audience, and the work behind every story.",
    stat: "Your publication, your terms",
    icon: PenLine,
  },
  login: {
    eyebrow: "The content partnership platform",
    title: "Good partnerships start with a good match.",
    text: "LinkLedger brings advertisers and trusted publishers to the same table.",
    stat: "Built for lasting partnerships",
    icon: Globe2,
  },
};

export function AuthShell({ children, role = "login" }: AuthShellProps) {
  const story = copy[role];
  const StoryIcon = story.icon;
  const isAdvertiser = role === "advertiser";
  const isPublisher = role === "publisher";
  const isSplit = true;

  return (
    <main
      className={`grid min-h-screen bg-white text-[#12211c] antialiased ${
        isSplit
          ? "lg:grid-cols-[minmax(0,46.7%)_minmax(0,1fr)]"
          : "lg:grid-cols-[minmax(0,0.92fr)_minmax(520px,1.08fr)]"
      }`}
    >
      {/* Left Story Panel */}
      <aside
        className={`relative hidden min-h-screen flex-col justify-between overflow-hidden lg:flex ${
          isSplit
            ? `bg-[#0a2d24] px-[49px] pt-10 ${isAdvertiser ? "pb-7" : "pb-10"}`
            : "border-r border-[#e5eae8] bg-[radial-gradient(circle_at_85%_75%,rgba(14,122,90,0.09),transparent_36%),linear-gradient(145deg,#f6faf8_0%,#edf6f1_100%)] px-10 py-9 xl:px-16"
        }`}
      >
        <Link
          href="/"
          aria-label="LinkLedger home"
          className={`inline-flex w-fit items-center gap-2.5 text-[19px] font-bold tracking-tight ${isSplit ? "!text-white" : "text-[#12211c]"}`}
        >
          <span
            className={`grid place-items-center bg-[#0e7a5a] text-[17px] text-white ${
              isSplit ? "size-9 rounded-[9px]" : "size-8 rounded-[7px]"
            }`}
          >
            L
          </span>
          LinkLedger
        </Link>

        {isSplit ? (
          <>
            <div className="my-auto w-full max-w-[560px]">
              <p className="mb-5 text-[14px] font-semibold text-[#9fd3bd]">{story.eyebrow}</p>
              <h1 className="text-[44px] font-bold leading-[1.1] tracking-[-1.5px] text-white">
                {isAdvertiser ? (
                  <>Find the right<br />publishers for<br />every campaign.</>
                ) : isPublisher ? (
                  <>Make your<br />editorial work<br />count.</>
                ) : (
                  <>Good partnerships<br />start with a<br />good match.</>
                )}
              </h1>
              <p className="mt-6 text-[17px] leading-[27px] text-[#c5d6cf]">
                {isAdvertiser ? (
                  <>Compare websites, choose placements and keep every<br />order in one place.</>
                ) : isPublisher ? (
                  <>Meet brands that value your voice, audience, and every<br />story you publish.</>
                ) : (
                  <>LinkLedger brings advertisers and trusted publishers to the<br />same table.</>
                )}
              </p>
            </div>
            <p className="text-[13px] text-[#a3bdb3]">© 2026 LinkLedger</p>
          </>
        ) : (
          <>
            <div className="relative z-10 my-auto w-full max-w-[490px] py-14">
              <p className="mb-5 text-xs font-bold uppercase tracking-[1.4px] text-[#0a6149]">{story.eyebrow}</p>
              <h1 className="max-w-[470px] text-[clamp(38px,4.1vw,54px)] font-semibold leading-[1.1] tracking-[-2px]">
                {story.title}
              </h1>
              <p className="mt-5 max-w-[410px] text-[17px] leading-[1.75] text-[#5f6f69]">{story.text}</p>
              <div className="flex w-fit items-center gap-3 rounded-xl border border-[#dce9e2] bg-white/80 px-4 py-3">
                <span className="grid size-7 place-items-center rounded-lg bg-[#e7f4ed] text-[#0e7a5a]">
                  <StoryIcon size={17} />
                </span>
                <span className="text-[13px] font-semibold text-[#12211c]">{story.stat}</span>
                <ArrowUpRight size={17} className="ml-2 text-[#0e7a5a]" />
              </div>
            </div>
            <p className="text-xs text-[#82918b]">© 2026 LinkLedger</p>
          </>
        )}
      </aside>

      {/* Right Form Panel */}
      <section
        className={`flex min-h-screen min-w-0 flex-col bg-[#f8faf9] px-5 py-8 sm:px-8 lg:px-10 xl:px-14 ${
          isAdvertiser || isPublisher ? "justify-start lg:pb-10 lg:pt-[125px]" : "justify-center"
        }`}
      >
        <div className="mb-10 lg:hidden">
          <Link href="/" aria-label="LinkLedger home" className="inline-flex items-center gap-2.5 text-[19px] font-bold tracking-tight">
            <span className="grid size-8 place-items-center rounded-lg bg-[#0e7a5a] text-[17px] text-white">L</span>
            LinkLedger
          </Link>
        </div>

        <div className={`mx-auto w-full ${isSplit ? "max-w-[480px]" : "max-w-[520px]"}`}>{children}</div>
      </section>
    </main>
);
}