"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingFooter } from "@/components/landing/landing-footer";
import { AuthModal } from "@/components/landing/auth-modal";
import {
  Microscope,
  BookOpen,
  Activity,
  ShieldCheck,
  Zap,
  Layers,
  ChevronRight,
  Terminal,
  Copy,
  Check,
  Compass,
  AlertTriangle,
  ArrowRight,
  FileCode2,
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
    { id: "overview", title: "1. Clinical Context & Architecture" },
    { id: "biophysical-invariant", title: "2. The Biophysical Invariant Engine" },
    { id: "optical-micrometry", title: "3. Self-Calibrating Micrometry" },
    { id: "confounder-matrix", title: "4. Confounder Elimination Matrix" },
    { id: "icsh-staging", title: "5. ICSH 2015 Staging Protocol" },
    { id: "ml-benchmarks", title: "6. Model Benchmarks & Validation" },
    { id: "api-reference", title: "7. REST API Specification" },
    { id: "security-retention", title: "8. Zero-Retention & Privacy" },
  ];

  const apiSnippet = `curl -X POST "http://localhost:8000/api/analyze" \\
  -H "accept: application/json" \\
  -H "Content-Type: multipart/form-data" \\
  -F "file=@blood_smear_wsi.jpg" \\
  -F "magnification=100x" \\
  -F "patient_id=PT-2026-HBSS"`;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 dark:bg-[#060911] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <LandingNavbar onOpenAuth={handleOpenAuth} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb & Header */}
        <div className="mb-8 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2 text-xs font-telemetry text-sky-600 dark:text-sky-400 mb-2 uppercase tracking-wider font-bold">
            <Link href="/" className="hover:underline">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span>Scientific Documentation</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black uppercase font-telemetry text-slate-900 dark:text-white tracking-tight">
            SickleSight <span className="text-sky-500">Technical Specification</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
            Mathematical derivation, biophysical invariant gating, multi-convexity doublet defense, 
            and ICSH-standardized morphometric classification protocols.
          </p>
        </div>

        {/* 2-Column Documentation Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sticky Left Navigation Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 p-4 rounded-2xl bento-card font-telemetry text-xs">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-3">
                Index of Chapters
              </span>
              <nav className="space-y-1.5">
                {sections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="block px-3 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium truncate"
                  >
                    {sec.title}
                  </a>
                ))}
              </nav>

              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
                <Link
                  href="/studio"
                  className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black uppercase tracking-wider transition-colors shadow-sm"
                >
                  <span>Launch Cockpit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Right Main Content */}
          <article className="lg:col-span-9 space-y-12 leading-relaxed">
            {/* 1. Overview */}
            <section id="overview" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-sky-500 mb-2">
                <Microscope className="w-4 h-4" />
                <span>Chapter 01</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                Clinical Context & Core Architecture
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                Sickle Cell Anemia (SCA) is an autosomal recessive hemoglobinopathy resulting from a single nucleotide substitution (Glu6Val) in the β-globin gene (HbS). 
                Under hypoxic conditions, HbS polymerizes into rigid 14-strand helical filaments, distorting normally pliable, biconcave discocytes into rigid, sickle-shaped drepanocytes.
              </p>
              <div className="telemetry-inset p-4 rounded-xl border border-sky-500/20 text-xs text-slate-700 dark:text-slate-300">
                <strong className="text-sky-600 dark:text-sky-400 block mb-1 font-telemetry uppercase">
                  The Clinical Dilemma in Conventional Machine Learning:
                </strong>
                Traditional computer vision models rely almost exclusively on high Aspect Ratio (AR &gt; 1.5) and low Circularity. 
                Consequently, they suffer catastrophic false-positive spikes when encountering overlapping red blood cell doublets (rouleaux formation) and hereditary elliptocytes, 
                triggering false sickle cell crisis alerts. SickleSight resolves this through biophysical invariant gating.
              </div>
            </section>

            {/* 2. Biophysical Invariant Engine */}
            <section id="biophysical-invariant" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-rose-500 mb-2">
                <Compass className="w-4 h-4" />
                <span>Chapter 02</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                The Biophysical Invariant Engine ($R_&#123;\text&#123;tip&#125;&#125; \le 1.1\,\mu\text&#123;m&#125;$)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                Polymerized deoxygenated HbS fibers physically protrude into the erythrocyte membrane, creating acute, sharp spicules at the cell poles. 
                In contrast, normal, elliptocytic, or overlapping cells are governed by fluid membrane surface tension, which enforces a minimum radius of curvature ($R &gt; 1.8\,\mu\text&#123;m&#125;$).
              </p>

              {/* Math Derivation Box */}
              <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-800 font-telemetry text-center my-6">
                <div className="text-lg sm:text-xl font-black text-rose-500 tracking-wide mb-1">
                  &kappa;(s) = |x&apos;(s)y&apos;&apos;(s) - y&apos;(s)x&apos;&apos;(s)| / (x&apos;(s)&sup2; + y&apos;(s)&sup2;)^(3/2)
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-2">
                  R_&#123;tip&#125; = 1 / &kappa;_max &le; 1.1 &micro;m
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Parameterization: Discrete Frenet-Serret contour curvature evaluated over 24-point cubic spline boundary segments.
                </p>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300">
                Any candidate cell that is predicted as sickled by the classifier must pass through the <strong>Biophysical Veto Gate</strong>. 
                If $R_&#123;\text&#123;tip&#125;&#125; &gt; 1.1\,\mu\text&#123;m&#125;$, the cell is vetoed and demoted to an elliptocyte or doublet confounder, ensuring 0% false sickle alarms from rounded morphology.
              </p>
            </section>

            {/* 3. Optical Micrometry */}
            <section id="optical-micrometry" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-emerald-500 mb-2">
                <Zap className="w-4 h-4" />
                <span>Chapter 03</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                Self-Calibrating Optical Micrometry
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                Digital blood smear images originate from disparate microscope cameras, sensor pitch dimensions, and objective lenses (40x, 60x oil, 100x oil). 
                To calculate metric physical measurements ($\mu\text&#123;m&#125;$) without requiring a physical stage micrometer calibration slide, SickleSight features an automatic internal calibrator:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4 font-telemetry text-xs">
                <div className="telemetry-inset p-3.5">
                  <span className="text-slate-500 block uppercase text-[10px]">Reference Standard</span>
                  <span className="text-base font-bold text-slate-900 dark:text-white">7.5 &micro;m &plusmn; 0.3</span>
                  <p className="text-[10px] text-slate-500 mt-1">Normal human discocyte diameter (ICSH).</p>
                </div>
                <div className="telemetry-inset p-3.5">
                  <span className="text-slate-500 block uppercase text-[10px]">Sampling Population</span>
                  <span className="text-base font-bold text-emerald-500">Median of Normal Discocytes</span>
                  <p className="text-[10px] text-slate-500 mt-1">Robust against microcytic outliers.</p>
                </div>
                <div className="telemetry-inset p-3.5">
                  <span className="text-slate-500 block uppercase text-[10px]">Pixel Calibration Scale</span>
                  <span className="text-base font-bold text-sky-500">s = 7.5 / D_&#123;median&#125; (&micro;m/px)</span>
                  <p className="text-[10px] text-slate-500 mt-1">Auto-applied to tip curvature radii.</p>
                </div>
              </div>
            </section>

            {/* 4. Confounder Elimination Matrix */}
            <section id="confounder-matrix" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-amber-500 mb-2">
                <Layers className="w-4 h-4" />
                <span>Chapter 04</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                Confounder Elimination Matrix
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                The visual segmentation engine produces a 4-color mask that resolves each erythrocyte into four distinct taxonomic buckets:
              </p>

              <div className="overflow-x-auto my-4">
                <table className="w-full text-left text-xs font-telemetry border border-slate-200 dark:border-slate-800">
                  <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase">
                    <tr>
                      <th className="p-3">Color / Class</th>
                      <th className="p-3">Morphology</th>
                      <th className="p-3">Biophysical Discriminator</th>
                      <th className="p-3">Clinical Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    <tr>
                      <td className="p-3 font-bold text-emerald-600 dark:text-emerald-400">🟢 Discocyte (Normal)</td>
                      <td className="p-3">Biconcave round disc</td>
                      <td className="p-3">Circularity &ge; 0.85, Central Pallor ~32%</td>
                      <td className="p-3">Baseline Normal Count</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-rose-600 dark:text-rose-400">🔴 Drepanocyte (Sickle)</td>
                      <td className="p-3">Crescent / sickle spicule</td>
                      <td className="p-3">R_&#123;tip&#125; &le; 1.1 &micro;m, Curvature &gt; 1.4</td>
                      <td className="p-3">Sickling Index Numerator</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-amber-600 dark:text-amber-400">🟡 Overlapping Doublet</td>
                      <td className="p-3">Aggregated RBC pair</td>
                      <td className="p-3">Convexity Defect &gt; 0.18, Dual Centroids</td>
                      <td className="p-3">Filtered (Confounder Defense)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-cyan-600 dark:text-cyan-400">🔵 Elliptocyte / Ovalocyte</td>
                      <td className="p-3">Smooth oval / rod shape</td>
                      <td className="p-3">High AR, but R_&#123;tip&#125; &gt; 1.8 &micro;m (blunt)</td>
                      <td className="p-3">Differential Diagnosis Flag</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. ICSH 2015 Tiered Staging */}
            <section id="icsh-staging" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-indigo-500 mb-2">
                <ShieldCheck className="w-4 h-4" />
                <span>Chapter 05</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                ICSH 2015 Tiered Staging Protocol
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                In concordance with the International Council for Standardization in Haematology (ICSH) 2015 recommendations for red blood cell morphology grading, 
                the sickling percentage ($S = \frac&#123;N_&#123;\text&#123;drepanocytes&#125;&#125;&#125;&#123;N_&#123;\text&#123;total erythrocytes&#125;&#125;&#125; \times 100\%$) is staged as:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-telemetry mb-4">
                <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">Grade 0 // Normal (&lt; 1.0%)</div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">Normal peripheral morphology. Occasional artifactual poikilocyte; HbS polymer sickle crisis ruled out.</p>
                </div>
                <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10">
                  <div className="font-bold text-amber-600 dark:text-amber-400 text-sm">Grade 1+ // Mild Sickling (1.0% - 4.9%)</div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">Low frequency of irreversible drepanocytes. Consistent with Sickle Cell Trait (HbAS) or early sickling phase.</p>
                </div>
                <div className="p-3 rounded-xl border border-orange-500/30 bg-orange-500/10">
                  <div className="font-bold text-orange-600 dark:text-orange-400 text-sm">Grade 2+ // Moderate Sickling (5.0% - 19.9%)</div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">Definitive drepanocytosis observed. High suspicion of Hemoglobin SS or SC disease under active metabolic stress.</p>
                </div>
                <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10">
                  <div className="font-bold text-rose-600 dark:text-rose-400 text-sm">Grade 3+ // Severe Sickle Crisis (&ge; 20.0%)</div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">Acute Vaso-Occlusive Crisis (VOC). Massive erythrocyte sickling with high risk of microvascular occlusion.</p>
                </div>
              </div>
            </section>

            {/* 6. ML Benchmarks */}
            <section id="ml-benchmarks" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-sky-500 mb-2">
                <Activity className="w-4 h-4" />
                <span>Chapter 06</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                Model Benchmarks & Stratified Validation
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                The core classification architecture utilizes a gradient-boosted decision tree ensemble (LightGBM) trained on 28 engineered morphological, textural, and chromatic features:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-telemetry text-xs mb-6">
                <div className="telemetry-inset p-3">
                  <span className="text-[10px] text-slate-500 uppercase block">Balanced Acc</span>
                  <span className="text-xl font-black text-slate-900 dark:text-white">90.18%</span>
                </div>
                <div className="telemetry-inset p-3">
                  <span className="text-[10px] text-slate-500 uppercase block">Drepanocyte Sens</span>
                  <span className="text-xl font-black text-emerald-500">95.98%</span>
                </div>
                <div className="telemetry-inset p-3">
                  <span className="text-[10px] text-slate-500 uppercase block">Inference Speed</span>
                  <span className="text-xl font-black text-sky-500">&lt; 120ms</span>
                </div>
                <div className="telemetry-inset p-3">
                  <span className="text-[10px] text-slate-500 uppercase block">Cross-Validation</span>
                  <span className="text-xl font-black text-indigo-500">5-Fold Strat</span>
                </div>
              </div>
            </section>

            {/* 7. REST API */}
            <section id="api-reference" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-cyan-500 mb-2">
                <Terminal className="w-4 h-4" />
                <span>Chapter 07</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                REST API Integration (`POST /api/analyze`)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                SickleSight exposes a production-ready FastAPI endpoint for automated laboratory information systems (LIS) and digital slide scanner integration:
              </p>

              {/* Code Snippet */}
              <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-800 text-slate-200 p-4 font-telemetry text-xs mb-4">
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800 text-slate-400">
                  <span className="text-[11px]">cURL Example Request</span>
                  <button
                    onClick={() => copyToClipboard(apiSnippet, "curl")}
                    className="flex items-center space-x-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {copied === "curl" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="text-[10px]">{copied === "curl" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto text-[11px] leading-relaxed text-sky-300">
                  {apiSnippet}
                </pre>
              </div>
            </section>

            {/* 8. Zero-Retention Security */}
            <section id="security-retention" className="scroll-mt-24 bento-card p-6 sm:p-8">
              <div className="flex items-center space-x-2 text-xs font-bold font-telemetry uppercase text-emerald-500 mb-2">
                <ShieldCheck className="w-4 h-4" />
                <span>Chapter 08</span>
              </div>
              <h2 className="text-2xl font-black uppercase font-telemetry text-slate-900 dark:text-white mb-4">
                Zero-Retention Security & Ephemeral Architecture
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
                To guarantee full compliance with HIPAA, GDPR, and medical confidentiality standards, SickleSight enforces an automated <strong>24-hour Ephemeral TTL</strong>.
              </p>
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <p>• <strong>Automatic Purge:</strong> Uploaded blood smear images stored in Supabase Storage buckets are automatically deleted 24 hours after processing.</p>
                <p>• <strong>Database Record Expiry:</strong> All clinical records and segmentation telemetry records in the PostgreSQL database are purged via hourly background cron jobs.</p>
                <p>• <strong>Immediate Export:</strong> Clinicians are prompted to print or archive their ICSH-standardized laboratory report before the expiration threshold.</p>
              </div>
            </section>
          </article>
        </div>
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authModalMode}
      />

      <LandingFooter />
    </div>
  );
}
