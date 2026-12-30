import Image from "next/image";

export default function TemporarilyClosedPage() {
  return (
    <main className="min-h-dvh bg-[#FAF8F5] text-[#2C221E] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-[#EFECE6] border border-[#DFD9CE] rounded-2xl p-8 text-center space-y-5">
        <div className="flex items-center justify-center gap-2.5">
          <Image
            src="/logo.svg"
            alt="SickleSight"
            width={42}
            height={32}
            priority
          />
          <span className="text-xl font-extrabold tracking-wide">
            <span className="text-[#A2102D]">SICKLE</span>
            <span className="text-[#0B2038]">SIGHT</span>
          </span>
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#C81E32]/10 text-[#C81E32] border border-[#C81E32]/25">
            Temporarily Closed
          </span>
          <h1 className="font-display text-3xl leading-tight text-[#2C221E]">
            Web studio is currently paused
          </h1>
          <p className="text-sm text-[#6B5B54] leading-relaxed">
            SickleSight is temporarily offline on the web while we focus on our
            offline mobile app and ongoing lab testing. We&apos;ll be back soon.
          </p>
        </div>

        <div className="pt-4 border-t border-[#DFD9CE] text-[11px] text-[#6B5B54] leading-relaxed">
          SickleSight is a visual screening aid and does not replace a medical
          diagnosis. Please confirm any results with a qualified healthcare
          professional and standard tests (HPLC / electrophoresis).
        </div>
      </div>
    </main>
  );
}
