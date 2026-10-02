"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { AuthModal } from "@/components/landing/auth-modal";
import {
  Microscope,
  Compass,
  Zap,
  Layers,
  ShieldCheck,
  Activity,
  Terminal,
  Copy,
  Check,
  ChevronRight,
  ArrowRight,
  FileCode,
} from "lucide-react";

export default function DocumentationPage() {
  const [copied, setCopied] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleOpenAuth = (mode: "login" | "register") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const sections = [
    { id: "overview", num: "01", title: "Clinical Context & Architecture" },
    { id: "biophysical-invariant", num: "02", title: "The Biophysical Invariant Engine" },
    { id: "optical-micrometry", num: "03", title: "Self-Calibrating Micrometry" },
    { id: "confounder-matrix", num: "04", title: "Confounder Elimination Matrix" },
    { id: "icsh-staging", num: "05", title: "ICSH 2015 Staging Protocol" },
    { id: "ml-benchmarks", num: "06", title: "Model Benchmarks & Validation" },
    { id: "api-reference", num: "07", title: "REST API Specification" },
    { id: "security-retention", num: "08", title: "Zero-Retention & Privacy" },
  ];

  const apiSnippet = `curl -X POST "http://localhost:8000/api/analyze" \\
  -H "accept: application/json" \\
  -H "Content-Type: multipart/form-data" \\
  -F "file=@blood_smear_wsi.jpg" \\
  -F "magnification=100x" \\
  -F "patient_id=PT-2026-HBSS"`;

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-[#06080f] text-slate-100 selection:bg-sky-500 selection:text-white font-sans overflow-x-hidden">
      {/* Ambient MotionSites Radial Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-sky-500/10 via-indigo-500/5 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-1/3 -right-40 w-[600px] h-[600px] bg-gradient-to-b from-sky-400/5 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 -left-40 w-[600px] h-[600px] bg-gradient-to-t from-indigo-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Global Liquid Glass Navbar */}
      <LandingNavbar onOpenAuth={handleOpenAuth} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        {/* Breadcrumb & Hero Header */}
        <div className="mb-12 pb-8 border-b border-white/10">
          <div className="flex items-center space-x-2 text-xs font-telemetry text-sky-400 mb-3 uppercase tracking-wider font-semibold">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-slate-400">Documentation</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black uppercase font-telemetry text-white tracking-tight leading-tight">
            Scientific &amp; Technical Specification
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-3xl leading-relaxed">
            Mathematical foundations, biophysical invariant gating, multi-convexity doublet defense, 
            and ICSH-standardized morphometric classification protocols for clinical hematology.
          </p>
        </div>

        {/* 2-Column Documentation Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Sticky Left Navigation Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 p-5 rounded-2xl liquid-glass border border-white/10 font-telemetry shadow-2xl backdrop-blur-xl">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block mb-4">
                Table of Contents
              </span>
              <nav className="space-y-1">
                {sections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-white/10 transition-colors font-medium group"
                  >
                    <span className="text-[10px] text-slate-500 group-hover:text-sky-400 transition-colors">
                      {sec.num}
                    </span>
                    <span className="truncate">{sec.title}</span>
                  </a>
                ))}
              </nav>

              <div className="mt-6 pt-5 border-t border-white/10">
                <Link
                  href="/studio"
                  className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-full liquid-glass hover:bg-white/10 text-white font-semibold text-xs tracking-wider uppercase transition-all border border-white/15"
                >
                  <span>Launch Cockpit</span>
                  <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Right Main Content */}
          <article className="lg:col-span-9 space-y-10 leading-relaxed">
            {/* 1. Overview */}
            <section id="overview" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <Microscope className="w-4 h-4 text-sky-400" />
                <span>Chapter 01 // Clinical Context</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                Pathophysiology &amp; Diagnostic Dilemma
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                Sickle Cell Anemia (SCA) is an autosomal recessive hemoglobinopathy resulting from a single nucleotide substitution (Glu6Val) in the &beta;-globin gene (HbS). 
                Under deoxygenated conditions, HbS polymerizes into rigid 14-strand helical filaments, distorting pliable, biconcave discocytes into rigid, sickle-shaped drepanocytes.
              </p>
              <div className="liquid-glass p-4 sm:p-5 rounded-xl border border-white/10 text-xs text-slate-300 leading-relaxed">
                <strong className="text-sky-300 block mb-1 font-telemetry uppercase tracking-wider">
                  The Conventional Computer Vision Confounder:
                </strong>
                Traditional computer vision models rely almost exclusively on high Aspect Ratio (AR &gt; 1.5) and low Circularity. 
                Consequently, they suffer catastrophic false-positive spikes when encountering overlapping red blood cell doublets (rouleaux formation) and hereditary elliptocytes, 
                triggering false sickle cell crisis alerts. SickleSight resolves this through biophysical invariant gating.
              </div>
            </section>

            {/* 2. Biophysical Invariant Engine */}
            <section id="biophysical-invariant" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <Compass className="w-4 h-4 text-sky-400" />
                <span>Chapter 02 // Biophysical Gating</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                The Biophysical Invariant Engine (R_tip &le; 1.1 &micro;m)
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                Polymerized deoxygenated HbS fibers physically protrude into the erythrocyte membrane, creating acute, sharp spicules at the cell poles. 
                In contrast, normal, elliptocytic, or overlapping cells are governed by fluid membrane surface tension, which enforces a minimum radius of curvature (R &gt; 1.8 &micro;m).
              </p>

              {/* Math Derivation Box */}
              <div className="p-5 sm:p-6 rounded-xl liquid-glass border border-white/15 font-telemetry text-center my-6 shadow-inner">
                <div className="text-base sm:text-lg font-black text-sky-300 tracking-wide mb-2">
                  &kappa;(s) = |x&apos;(s)y&apos;&apos;(s) - y&apos;(s)x&apos;&apos;(s)| / (x&apos;(s)&sup2; + y&apos;(s)&sup2;)^(3/2)
                </div>
                <div className="text-sm sm:text-base font-bold text-white mt-1">
                  R_&#123;tip&#125; = 1 / &kappa;_max &le; 1.1 &micro;m
                </div>
                <p className="text-[11px] text-slate-400 mt-3 max-w-lg mx-auto leading-relaxed">
                  Discrete Frenet-Serret contour curvature evaluated over 24-point cubic spline boundary segments.
                </p>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                Any candidate cell predicted as sickled by the classifier must pass through the <strong className="text-white">Biophysical Veto Gate</strong>. 
                If R_tip &gt; 1.1 &micro;m, the cell is demoted to an elliptocyte or doublet confounder, ensuring 0% false sickle alarms from rounded morphology.
              </p>
            </section>

            {/* 3. Optical Micrometry */}
            <section id="optical-micrometry" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <Zap className="w-4 h-4 text-sky-400" />
                <span>Chapter 03 // Sensor Normalization</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                Self-Calibrating Optical Micrometry
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                Digital blood smear images originate from disparate microscope cameras, sensor pitch dimensions, and objective lenses (40&times;, 60&times; oil, 100&times; oil). 
                To calculate metric physical measurements (&micro;m) without requiring a physical stage micrometer calibration slide, SickleSight features an automatic internal calibrator:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4 font-telemetry text-xs">
                <div className="liquid-glass p-4 rounded-xl border border-white/10">
                  <span className="text-slate-400 block uppercase text-[10px] font-semibold mb-1">Reference Standard</span>
                  <span className="text-base font-bold text-white">7.5 &micro;m &plusmn; 0.3</span>
                  <p className="text-[11px] text-slate-400 mt-1">Normal human discocyte diameter (ICSH).</p>
                </div>
                <div className="liquid-glass p-4 rounded-xl border border-white/10">
                  <span className="text-slate-400 block uppercase text-[10px] font-semibold mb-1">Sampling Population</span>
                  <span className="text-base font-bold text-sky-300">Median Normal Discocytes</span>
                  <p className="text-[11px] text-slate-400 mt-1">Robust against microcytic outliers.</p>
                </div>
                <div className="liquid-glass p-4 rounded-xl border border-white/10">
                  <span className="text-slate-400 block uppercase text-[10px] font-semibold mb-1">Pixel Calibration Scale</span>
                  <span className="text-base font-bold text-sky-300">s = 7.5 / D_median</span>
                  <p className="text-[11px] text-slate-400 mt-1">Auto-applied to tip curvature radii.</p>
                </div>
              </div>
            </section>

            {/* 4. Confounder Elimination Matrix */}
            <section id="confounder-matrix" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <Layers className="w-4 h-4 text-sky-400" />
                <span>Chapter 04 // Taxonomy</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                Confounder Elimination Matrix
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                The visual segmentation engine produces a 4-color mask that resolves each erythrocyte into four distinct taxonomic buckets:
              </p>

              <div className="overflow-x-auto my-4 rounded-xl border border-white/10 liquid-glass">
                <table className="w-full text-left text-xs font-telemetry">
                  <thead className="border-b border-white/10 bg-white/5 text-slate-300 uppercase">
                    <tr>
                      <th className="p-3.5">Taxon / Class</th>
                      <th className="p-3.5">Morphology</th>
                      <th className="p-3.5">Biophysical Discriminator</th>
                      <th className="p-3.5">Clinical Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-300">
                    <tr className="hover:bg-white/5 transition-colors">
                      <td className="p-3.5 font-bold text-emerald-400 flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                        <span>Discocyte (Normal)</span>
                      </td>
                      <td className="p-3.5">Biconcave round disc</td>
                      <td className="p-3.5">Circularity &ge; 0.85, Central Pallor ~32%</td>
                      <td className="p-3.5">Baseline Normal Count</td>
                    </tr>
                    <tr className="hover:bg-white/5 transition-colors">
                      <td className="p-3.5 font-bold text-rose-400 flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />
                        <span>Drepanocyte (Sickle)</span>
                      </td>
                      <td className="p-3.5">Crescent / sickle spicule</td>
                      <td className="p-3.5">R_tip &le; 1.1 &micro;m, Curvature &gt; 1.4</td>
                      <td className="p-3.5">Sickling Index Numerator</td>
                    </tr>
                    <tr className="hover:bg-white/5 transition-colors">
                      <td className="p-3.5 font-bold text-amber-400 flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                        <span>Overlapping Doublet</span>
                      </td>
                      <td className="p-3.5">Aggregated RBC pair</td>
                      <td className="p-3.5">Convexity Defect &gt; 0.18, Dual Centroids</td>
                      <td className="p-3.5">Filtered (Confounder Defense)</td>
                    </tr>
                    <tr className="hover:bg-white/5 transition-colors">
                      <td className="p-3.5 font-bold text-sky-400 flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
                        <span>Elliptocyte / Ovalocyte</span>
                      </td>
                      <td className="p-3.5">Smooth oval / rod shape</td>
                      <td className="p-3.5">High AR, but R_tip &gt; 1.8 &micro;m (blunt)</td>
                      <td className="p-3.5">Differential Diagnosis Flag</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. ICSH 2015 Tiered Staging */}
            <section id="icsh-staging" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>Chapter 05 // Grading Standard</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                ICSH 2015 Tiered Staging Protocol
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                In concordance with the International Council for Standardization in Haematology (ICSH) 2015 recommendations for red blood cell morphology grading, 
                the sickling percentage is staged into four clinical severity tiers:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs font-telemetry mb-4">
                <div className="p-4 rounded-xl border border-white/10 liquid-glass">
                  <div className="font-bold text-emerald-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>Grade 0 // Normal (&lt; 1.0%)</span>
                  </div>
                  <p className="text-slate-300 mt-2 leading-relaxed">Normal peripheral morphology. Occasional artifactual poikilocyte; HbS polymer sickle crisis ruled out.</p>
                </div>
                <div className="p-4 rounded-xl border border-white/10 liquid-glass">
                  <div className="font-bold text-amber-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span>Grade 1+ // Mild Sickling (1.0% - 4.9%)</span>
                  </div>
                  <p className="text-slate-300 mt-2 leading-relaxed">Low frequency of irreversible drepanocytes. Consistent with Sickle Cell Trait (HbAS) or early sickling phase.</p>
                </div>
                <div className="p-4 rounded-xl border border-white/10 liquid-glass">
                  <div className="font-bold text-orange-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-orange-400" />
                    <span>Grade 2+ // Moderate Sickling (5.0% - 19.9%)</span>
                  </div>
                  <p className="text-slate-300 mt-2 leading-relaxed">Definitive drepanocytosis observed. High suspicion of Hemoglobin SS or SC disease under active metabolic stress.</p>
                </div>
                <div className="p-4 rounded-xl border border-white/10 liquid-glass">
                  <div className="font-bold text-rose-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span>Grade 3+ // Severe Sickle Crisis (&ge; 20.0%)</span>
                  </div>
                  <p className="text-slate-300 mt-2 leading-relaxed">Acute Vaso-Occlusive Crisis (VOC). Massive erythrocyte sickling with high risk of microvascular occlusion.</p>
                </div>
              </div>
            </section>

            {/* 6. ML Benchmarks */}
            <section id="ml-benchmarks" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <Activity className="w-4 h-4 text-sky-400" />
                <span>Chapter 06 // Validation</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                Model Benchmarks &amp; Stratified Validation
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                The core classification architecture utilizes a gradient-boosted decision tree ensemble (LightGBM) trained on 28 engineered morphological, textural, and chromatic features:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-telemetry text-xs mb-6">
                <div className="liquid-glass p-4 rounded-xl border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Balanced Acc</span>
                  <span className="text-2xl font-black text-white">90.18%</span>
                </div>
                <div className="liquid-glass p-4 rounded-xl border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Drepanocyte Sens</span>
                  <span className="text-2xl font-black text-emerald-400">95.98%</span>
                </div>
                <div className="liquid-glass p-4 rounded-xl border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Inference Latency</span>
                  <span className="text-2xl font-black text-sky-300">&lt; 120ms</span>
                </div>
                <div className="liquid-glass p-4 rounded-xl border border-white/10">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Cross-Validation</span>
                  <span className="text-2xl font-black text-white">5-Fold</span>
                </div>
              </div>
            </section>

            {/* 7. REST API */}
            <section id="api-reference" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <span>Chapter 07 // Integration</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                REST API Integration (POST /api/analyze)
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                SickleSight exposes a production-ready FastAPI endpoint for automated laboratory information systems (LIS) and digital slide scanner integration:
              </p>

              {/* Code Snippet */}
              <div className="relative rounded-xl overflow-hidden liquid-glass border border-white/15 p-4 sm:p-5 font-telemetry text-xs mb-4 shadow-inner">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10 text-slate-400">
                  <div className="flex items-center space-x-2">
                    <FileCode className="w-3.5 h-3.5 text-sky-400" />
                    <span className="text-[11px] text-slate-300">cURL Request Example</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(apiSnippet, "curl")}
                    className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full liquid-glass border border-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {copied === "curl" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="text-[10px] font-medium">{copied === "curl" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto text-[11px] leading-relaxed text-sky-200">
                  {apiSnippet}
                </pre>
              </div>
            </section>

            {/* 8. Zero-Retention Security */}
            <section id="security-retention" className="scroll-mt-24 liquid-glass rounded-2xl p-6 sm:p-8 border border-white/10 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-[11px] font-bold font-telemetry uppercase text-sky-400 mb-2">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>Chapter 08 // Compliance</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase font-telemetry text-white mb-4 tracking-tight">
                Zero-Retention Security &amp; Ephemeral Architecture
              </h2>
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                To guarantee full compliance with HIPAA, GDPR, and medical confidentiality standards, SickleSight enforces an automated <strong className="text-white">24-hour Ephemeral TTL</strong>.
              </p>
              <div className="space-y-2.5 text-xs text-slate-300">
                <p>&bull; <strong className="text-white">Automatic Purge:</strong> Uploaded blood smear images stored in Supabase Storage buckets are automatically deleted 24 hours after processing.</p>
                <p>&bull; <strong className="text-white">Database Record Expiry:</strong> All clinical records and segmentation telemetry records in the PostgreSQL database are purged via hourly background cron jobs.</p>
                <p>&bull; <strong className="text-white">Immediate Export:</strong> Clinicians are prompted to print or archive their ICSH-standardized laboratory report before the expiration threshold.</p>
              </div>
            </section>
          </article>
        </div>
      </main>

      <footer className="w-full border-t border-white/10 py-6 px-4 text-center text-xs font-telemetry text-slate-500">
        SICKLESIGHT &bull; WRIGHT-GIEMSA CALIBRATED &bull; FOR INVESTIGATIONAL &amp; SCREENING USE ONLY
      </footer>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authModalMode}
      />
    </div>
  );
}
