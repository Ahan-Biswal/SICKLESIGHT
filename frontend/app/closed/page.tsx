import Image from "next/image";
import {
  Download,
  Monitor,
  ShieldCheck,
  Smartphone,
  FileText,
  WifiOff,
  CheckCircle2,
  Eye,
} from "lucide-react";

const ANDROID_RELEASE_URL =
  "https://github.com/Ahan-Biswal/SICKLESIGHT/releases/latest/download/SickleSight-v1.0.0.apk";
const RELEASES_PAGE_URL =
  "https://github.com/Ahan-Biswal/SICKLESIGHT/releases";

export default function ProductDownloadPage() {
  return (
    <main className="min-h-dvh bg-[#FAF8F5] text-[#2C221E] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur border-b border-[#DFD9CE]">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.svg"
              alt="SickleSight"
              width={36}
              height={27}
              priority
            />
            <span className="text-lg font-extrabold tracking-wide">
              <span className="text-[#A2102D]">SICKLE</span>
              <span className="text-[#0B2038]">SIGHT</span>
            </span>
          </div>
          <a
            href={ANDROID_RELEASE_URL}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#C81E32] hover:bg-[#A81829] text-[#FAF8F5] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download APK</span>
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto w-full px-5 pt-14 pb-12 sm:pt-20 sm:pb-16">
        <div className="max-w-2xl space-y-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#0F766E]/10 text-[#0F766E] border border-[#0F766E]/25">
            <WifiOff className="w-3.5 h-3.5" />
            100% Offline Mobile Screening
          </span>

          <h1 className="font-display text-4xl sm:text-5xl leading-[1.08] text-[#2C221E]">
            SickleSight is now an offline app
          </h1>

          <p className="text-base sm:text-lg text-[#6B5B54] leading-relaxed">
            Screen peripheral blood smears for Sickle Cell Anemia directly on
            your Android phone—no internet required, no cloud uploads, and
            instant 2-page clinical PDF reports.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <a
              href={ANDROID_RELEASE_URL}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold bg-[#C81E32] hover:bg-[#A81829] text-[#FAF8F5] transition-colors shadow-sm"
            >
              <Smartphone className="w-4 h-4" />
              <span>Download for Android (.apk)</span>
            </a>
            <a
              href={RELEASES_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold bg-[#EFECE6] hover:bg-[#e4dfd6] text-[#2C221E] border border-[#DFD9CE] transition-colors"
            >
              <span>View Releases</span>
            </a>
          </div>

          <p className="text-xs text-[#6B5B54] font-telemetry">
            v1.0.0 &bull; ~39 MB &bull; Android 8.0+ (arm64-v8a) &bull; Offline
            on-device inference
          </p>
        </div>
      </section>

      {/* Platform Download Cards */}
      <section className="max-w-5xl mx-auto w-full px-5 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Android Card */}
          <div className="bg-[#FFFFFF] border border-[#DFD9CE] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-semibold text-base text-[#2C221E]">
                    SickleSight for Android
                  </h2>
                  <p className="text-xs text-[#6B5B54]">APK Installer &bull; v1.0.0</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#0F766E]/10 text-[#0F766E]">
                Available
              </span>
            </div>
            <p className="text-sm text-[#6B5B54] leading-relaxed">
              Capture smears through your microscope eyepiece with the built-in
              alignment guide, get plain-language quality checks, and export
              ready-to-share PDF reports offline.
            </p>
            <a
              href={ANDROID_RELEASE_URL}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#C81E32] hover:bg-[#A81829] text-[#FAF8F5] transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download APK (~39 MB)</span>
            </a>
          </div>

          {/* Windows Card */}
          <div className="bg-[#EFECE6] border border-[#DFD9CE] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#2C221E]/10 text-[#2C221E] flex items-center justify-center">
                  <Monitor className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-semibold text-base text-[#2C221E]">
                    SickleSight for Windows
                  </h2>
                  <p className="text-xs text-[#6B5B54]">Desktop Installer (.exe)</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#2C221E]/10 text-[#6B5B54]">
                Coming Soon
              </span>
            </div>
            <p className="text-sm text-[#6B5B54] leading-relaxed">
              Standalone offline Windows desktop edition is planned next so labs
              can run the full screening pipeline on any PC without a browser or
              internet connection.
            </p>
            <div className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#DFD9CE]/60 text-[#6B5B54] cursor-not-allowed">
              In Development
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-5xl mx-auto w-full px-5 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#EFECE6] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#0F766E]" />
            <h3 className="font-semibold text-sm text-[#2C221E]">
              Two-Tier Quality Check
            </h3>
            <p className="text-xs text-[#6B5B54] leading-relaxed">
              Checks focus, brightness, stain visibility, cell count, and
              clumping before screening—giving plain-language tips if a photo
              needs to be retaken.
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
            <Eye className="w-5 h-5 text-[#0891B2]" />
            <h3 className="font-semibold text-sm text-[#2C221E]">
              Eyepiece Focus & Overlays
            </h3>
            <p className="text-xs text-[#6B5B54] leading-relaxed">
              Automatically ignores distorted eyepiece borders using a 12%
              safety inset mask and highlights normal, sickle, oval, and
              touching cells.
            </p>
          </div>
          <div className="bg-[#2C221E] text-[#FAF8F5] rounded-2xl p-5 space-y-2">
            <FileText className="w-5 h-5 text-[#FAF8F5]" />
            <h3 className="font-semibold text-sm">2-Page Lab PDF Report</h3>
            <p className="text-xs text-[#DFD9CE] leading-relaxed">
              Generates clean A4 screening reports with patient details,
              reference intervals, annotated smear overlay, and flagged sickle
              cell crops.
            </p>
          </div>
        </div>
      </section>

      {/* Validation & Install Steps */}
      <section className="max-w-5xl mx-auto w-full px-5 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Metrics */}
          <div className="bg-[#FFFFFF] border border-[#DFD9CE] rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-semibold text-base text-[#2C221E]">
                Validation Summary
              </h2>
              <p className="text-xs text-[#6B5B54] mt-1">
                Cross-validated on 1,808 blood smears across Kaggle (Uganda),
                Chula-RBC-12, and ErythrocytesIDB.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Balanced Accuracy", "92.09%"],
                ["Sensitivity", "92.15%"],
                ["Specificity", "92.03%"],
                ["ROC-AUC", "0.9741"],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="bg-[#FAF8F5] border border-[#DFD9CE] rounded-xl p-3"
                >
                  <div className="text-[11px] text-[#6B5B54]">{label}</div>
                  <div className="text-lg font-bold font-telemetry text-[#2C221E]">
                    {val}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Install Steps */}
          <div className="bg-[#EFECE6] border border-[#DFD9CE] rounded-2xl p-6 space-y-3">
            <h2 className="font-semibold text-base text-[#2C221E]">
              How to Install on Android
            </h2>
            <ol className="space-y-2.5 text-sm text-[#2C221E]">
              {[
                "Tap Download for Android (.apk) above on your phone.",
                "Open the downloaded file and allow \"Install unknown apps\" if prompted.",
                "Launch SickleSight, enter patient details, and capture or pick a blood smear photo—no internet needed.",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm text-[#6B5B54] leading-relaxed">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Footer Disclaimer */}
      <footer className="mt-auto bg-[#EFECE6] border-t border-[#DFD9CE]">
        <div className="max-w-5xl mx-auto px-5 py-5 text-center text-[11px] text-[#6B5B54] leading-relaxed">
          <strong className="text-[#2C221E]">Medical Screening Notice:</strong>{" "}
          SickleSight is a visual screening aid and does not replace a full
          medical diagnosis. Positive or uncertain results must be confirmed by
          a qualified healthcare professional alongside standard laboratory
          tests (HPLC / hemoglobin electrophoresis).
        </div>
      </footer>
    </main>
  );
}
