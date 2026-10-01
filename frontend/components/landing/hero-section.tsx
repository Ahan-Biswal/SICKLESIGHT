"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Layers,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  FlaskConical,
  GraduationCap,
  Stethoscope,
} from "lucide-react";
import { BorderBeam } from "@/components/magicui/border-beam";

type MorphologyType = "sickle" | "normal" | "doublet" | "elliptocyte";

interface MorphologyInfo {
  id: MorphologyType;
  label: string;
  tag: string;
  color: string;
  pillBg: string;
  description: string;
  visualClue: string;
  clinicalMeaning: string;
  action: string;
}

const MORPHOLOGY_CARDS: readonly MorphologyInfo[] = [
  {
    id: "sickle",
    label: "Sickle Cell (Drepanocyte)",
    tag: "PATHOGNOMONIC",
    color: "border-rose-500/40 text-rose-500 bg-rose-500/10",
    pillBg: "bg-rose-500",
    description:
      "Elongated, crescent- or sickle-shaped erythrocyte with pointed poles caused by polymerized hemoglobin S. Classified as irreversible drepanocytes.",
    visualClue: "Pointed crescent ends with absent central pallor",
    clinicalMeaning: "Definitive marker for Sickle Cell Anemia / Crisis",
    action: "Counted in Sickling Index",
  },
  {
    id: "normal",
    label: "Normal RBC (Discocyte)",
    tag: "HEALTHY BASELINE",
    color: "border-emerald-500/40 text-emerald-500 bg-emerald-500/10",
    pillBg: "bg-emerald-500",
    description:
      "Standard biconcave erythrocyte with a smooth circular boundary and a healthy central area of pallor comprising about one-third of the cell.",
    visualClue: "Circular symmetry with regular central pallor",
    clinicalMeaning: "Normal oxygen-carrying red blood cell",
    action: "Denominator in Sickling Ratio",
  },
  {
    id: "doublet",
    label: "Overlapping Cells (Doublets)",
    tag: "FILTERED CLUSTER",
    color: "border-amber-500/40 text-amber-500 bg-amber-500/10",
    pillBg: "bg-amber-500",
    description:
      "Two or more touching red blood cells. Conventional tools mistakenly flag these as sickled cells; SickleSight safely detects and excludes them.",
    visualClue: "Boundary pinch notch between overlapping cells",
    clinicalMeaning: "Preparation artifact, not a sickled cell",
    action: "Excluded to Prevent False Positives",
  },
  {
    id: "elliptocyte",
    label: "Ovalocyte / Elliptocyte",
    tag: "DIFFERENTIAL LOOKALIKE",
    color: "border-cyan-500/40 text-cyan-500 bg-cyan-500/10",
    pillBg: "bg-cyan-500",
    description:
      "Oval or egg-shaped red blood cell. Although elongated, its rounded tips differentiate it from true sharp-tipped sickle cells.",
    visualClue: "Smooth oval shape with rounded (blunt) ends",
    clinicalMeaning: "Found in hereditary elliptocytosis or iron deficiency",
    action: "Differentiated from Sickle Cells",
  },
];

interface HeroSectionProps {
  onEnterStudio: () => void;
}

export const HeroSection = ({ onEnterStudio }: HeroSectionProps) => {
  const [activeTab, setActiveTab] = useState<MorphologyType>("sickle");

  const currentMorphology =
    MORPHOLOGY_CARDS.find((m) => m.id === activeTab) || MORPHOLOGY_CARDS[0];

  return (
    <section className="relative w-full max-w-7xl mx-auto py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6">
        {/* TILE 1: Primary Hero Command Center (Full Span 12) */}
        <div className="md:col-span-12 bento-card p-6 sm:p-10 flex flex-col justify-between relative overflow-hidden group bg-gradient-to-br from-sky-50/90 via-slate-50/95 to-indigo-50/80 dark:bg-[#0a0e17] border-sky-200/90 dark:border-slate-800 shadow-md shadow-sky-950/5">
          {/* Dark Mode Hover Border Beam */}
          <div className="hidden dark:block opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <BorderBeam
              size={360}
              duration={9}
              borderWidth={1.5}
              colorFrom="#00f0ff"
              colorTo="#38bdf8"
            />
          </div>

          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-sky-500/15 via-indigo-500/5 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

          <div className="relative z-10">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-4 font-telemetry">
              SICKLE<span className="text-sky-500">SIGHT</span>
              <span className="block text-xl sm:text-2xl lg:text-3xl font-bold tracking-normal normal-case text-slate-600 dark:text-slate-300 mt-1">
                Automated Blood Smear Screening &amp; Sickle Cell Morphotriage
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl mb-8">
              Screen microscopic blood smears in seconds. Automatically detect sickled red blood cells (drepanocytes),
              safely distinguish true sickle forms from overlapping cell clusters, and generate standardized laboratory reports
              ready for clinical review and research study.
            </p>
          </div>

          {/* Action CTAs */}
          <div className="relative z-10">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onEnterStudio}
                className="inline-flex items-center space-x-2.5 px-6 py-3.5 rounded font-telemetry text-xs sm:text-sm font-black uppercase tracking-wider text-white bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 shadow-md shadow-sky-600/25 hover:shadow-sky-600/40 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
              >
                <span>Launch Diagnostic Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <Link
                href="/docs"
                className="inline-flex items-center space-x-2 px-5 py-3.5 rounded font-telemetry text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 bg-white/90 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 transition-all hover:scale-[1.01] active:scale-[0.99]"
              >
                <FileText className="w-4 h-4 text-sky-500" />
                <span>View Documentation</span>
              </Link>
            </div>
          </div>
        </div>

        {/* TILE 2: 4-Color Morphology Inspector (Span 7) */}
        <div className="md:col-span-12 lg:col-span-7 bento-card p-6 flex flex-col justify-between relative overflow-hidden group bg-gradient-to-br from-sky-50/75 via-white/95 to-cyan-50/65 dark:bg-[#0a0e17] border-sky-200/80 dark:border-slate-800 shadow-md shadow-sky-950/5">
          {/* Dark Mode Hover Border Beam */}
          <div className="hidden dark:block opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <BorderBeam
              size={280}
              duration={8}
              borderWidth={1.5}
              colorFrom="#00f0ff"
              colorTo="#818cf8"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-sky-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider font-telemetry text-slate-900 dark:text-white">
                  4-Color Erythrocyte Inspector
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase font-telemetry">
                Click to Inspect
              </span>
            </div>

            {/* Cell Selection Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
              {MORPHOLOGY_CARDS.map((m) => {
                const isActive = activeTab === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveTab(m.id)}
                    className={`p-2.5 rounded border text-left transition-all cursor-pointer ${
                      isActive
                        ? "bg-sky-100/70 dark:bg-slate-800 border-sky-400 dark:border-slate-600 shadow-xs ring-1 ring-sky-400/30"
                        : "bg-white/80 dark:bg-transparent border-slate-200/80 dark:border-slate-800 hover:bg-white hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className={`w-2 h-2 rounded-[2px] ${m.pillBg}`}></span>
                      <span className="text-[10px] font-extrabold uppercase font-telemetry text-slate-900 dark:text-white truncate">
                        {m.id}
                      </span>
                    </div>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate">
                      {m.tag}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Cell Description Card */}
            <div className={`telemetry-inset p-4 rounded border ${currentMorphology.color} mb-4 transition-all bg-white/90 dark:bg-slate-900/80`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-sm font-black uppercase font-telemetry text-slate-900 dark:text-white">
                  {currentMorphology.label}
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-[3px] uppercase font-telemetry border border-current">
                  {currentMorphology.tag}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                {currentMorphology.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-telemetry">
                <div className="p-2 rounded-[3px] bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/50 shadow-xs">
                  <span className="text-[9px] text-slate-500 uppercase block">Visual Hallmark</span>
                  <span className="font-bold text-slate-900 dark:text-white">{currentMorphology.visualClue}</span>
                </div>
                <div className="p-2 rounded-[3px] bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/50 shadow-xs">
                  <span className="text-[9px] text-slate-500 uppercase block">Clinical Meaning</span>
                  <span className="font-bold text-slate-900 dark:text-white">{currentMorphology.clinicalMeaning}</span>
                </div>
                <div className="p-2 rounded-[3px] bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/50 shadow-xs">
                  <span className="text-[9px] text-slate-500 uppercase block">System Action</span>
                  <span className="font-bold text-slate-900 dark:text-white">{currentMorphology.action}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-telemetry pt-2">
            <span>Visual Mask: 🟢 Normal • 🔴 Sickle • 🟡 Doublet • 🔵 Ovalocyte</span>
            <Link href="/docs" className="text-sky-600 dark:text-sky-400 font-bold hover:underline inline-flex items-center">
              <span>Scientific Guide</span>
              <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>
        </div>

        {/* TILE 3: 3-Step Simple Workflow (Span 5) */}
        <div className="md:col-span-12 lg:col-span-5 bento-card p-6 flex flex-col justify-between relative overflow-hidden group bg-gradient-to-br from-emerald-50/65 via-white/95 to-teal-50/55 dark:bg-[#0a0e17] border-emerald-200/80 dark:border-slate-800 shadow-md shadow-emerald-950/5">
          {/* Dark Mode Hover Border Beam */}
          <div className="hidden dark:block opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <BorderBeam
              size={240}
              duration={7}
              borderWidth={1.5}
              colorFrom="#00f59b"
              colorTo="#10b981"
            />
          </div>

          <div>
            <div className="flex items-center space-x-2 mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider font-telemetry text-slate-900 dark:text-white">
                How It Works in 3 Steps
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Designed for rapid hands-on use in laboratories, university practicals, and clinical research:
            </p>

            <div className="space-y-3 text-xs font-telemetry">
              <div className="flex items-start space-x-3 p-2.5 rounded bg-white/90 dark:bg-slate-800/40 border border-emerald-200/60 dark:border-slate-800 shadow-xs">
                <span className="w-6 h-6 rounded-[3px] bg-sky-500/20 text-sky-600 dark:text-sky-400 font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">Upload Smear Micrograph</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                    Drop in any standard microscopy photo (JPG or PNG). Sample slides are also available with one click.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-2.5 rounded bg-white/90 dark:bg-slate-800/40 border border-emerald-200/60 dark:border-slate-800 shadow-xs">
                <span className="w-6 h-6 rounded-[3px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">Instant Visual Morphotriage</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                    Cells are automatically counted and segmented with interactive 4-color borders and an interactive 2.2x magnifier.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-2.5 rounded bg-white/90 dark:bg-slate-800/40 border border-emerald-200/60 dark:border-slate-800 shadow-xs">
                <span className="w-6 h-6 rounded-[3px] bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">Laboratory Screening Report</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                    Get an instant ICSH Grade, Sickling Index percentage, and an official A4 printable PDF screening sheet.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TILE 4: Standard ICSH Grading Scale (Span 6) */}
        <div className="md:col-span-12 lg:col-span-6 bento-card p-6 flex flex-col justify-between relative overflow-hidden group bg-gradient-to-br from-indigo-50/65 via-white/95 to-violet-50/55 dark:bg-[#0a0e17] border-indigo-200/80 dark:border-slate-800 shadow-md shadow-indigo-950/5">
          {/* Dark Mode Hover Border Beam */}
          <div className="hidden dark:block opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <BorderBeam
              size={260}
              duration={8}
              borderWidth={1.5}
              colorFrom="#818cf8"
              colorTo="#c084fc"
            />
          </div>

          <div>
            <div className="flex items-center space-x-2 mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
              <ShieldCheck className="w-4 h-4 text-indigo-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider font-telemetry text-slate-900 dark:text-white">
                Standard ICSH Morphological Grading
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Results are calibrated directly into standard International Council for Standardization in Haematology (ICSH) morphological grades:
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 font-telemetry text-center">
              <div className="p-2.5 rounded-[3px] bg-emerald-50/90 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 shadow-xs">
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase block">Grade 0</span>
                <span className="text-xs font-black text-slate-900 dark:text-white">&lt; 1.0%</span>
                <span className="text-[9px] text-slate-500 block">Normal</span>
              </div>
              <div className="p-2.5 rounded-[3px] bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 shadow-xs">
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase block">Grade 1+</span>
                <span className="text-xs font-black text-slate-900 dark:text-white">1 - 4.9%</span>
                <span className="text-[9px] text-slate-500 block">Mild Sickling</span>
              </div>
              <div className="p-2.5 rounded-[3px] bg-orange-50/90 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 shadow-xs">
                <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase block">Grade 2+</span>
                <span className="text-xs font-black text-slate-900 dark:text-white">5 - 19.9%</span>
                <span className="text-[9px] text-slate-500 block">Moderate</span>
              </div>
              <div className="p-2.5 rounded-[3px] bg-rose-50/90 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 shadow-xs">
                <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase block">Grade 3+</span>
                <span className="text-xs font-black text-slate-900 dark:text-white">&ge; 20.0%</span>
                <span className="text-[9px] text-slate-500 block">Severe Sickle Crisis</span>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
              Every completed scan provides individual cell counts, anisocytosis (RDW-CV surrogate), and hypochromia metrics.
            </p>
          </div>
        </div>

        {/* TILE 5: Built for Students, Researchers & Clinicians (Span 6) */}
        <div className="md:col-span-12 lg:col-span-6 bento-card p-6 flex flex-col justify-between relative overflow-hidden group bg-gradient-to-br from-amber-50/60 via-white/95 to-rose-50/50 dark:bg-[#0a0e17] border-amber-200/80 dark:border-slate-800 shadow-md shadow-amber-950/5">
          {/* Dark Mode Hover Border Beam */}
          <div className="hidden dark:block opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <BorderBeam
              size={260}
              duration={8}
              borderWidth={1.5}
              colorFrom="#fbbf24"
              colorTo="#f43f5e"
            />
          </div>

          <div>
            <div className="flex items-center space-x-2 mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
              <FlaskConical className="w-4 h-4 text-sky-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider font-telemetry text-slate-900 dark:text-white">
                Who SickleSight is Built For
              </h3>
            </div>

            <div className="space-y-3 my-2">
              <div className="flex items-start space-x-3 p-2.5 rounded bg-white/80 dark:bg-slate-800/30 border border-slate-200/70 dark:border-slate-800/60 shadow-xs">
                <div className="w-8 h-8 rounded-[3px] bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Medical &amp; Biomedical Students</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                    Interactive training on peripheral blood smear poikilocytosis with real-time visual contours and instant feedback.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-2.5 rounded bg-white/80 dark:bg-slate-800/30 border border-slate-200/70 dark:border-slate-800/60 shadow-xs">
                <div className="w-8 h-8 rounded-[3px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <FlaskConical className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Hematology &amp; AI Researchers</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                    Batch screening capability to process dozens of smear files simultaneously and export quantitative cell metrics.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-2.5 rounded bg-white/80 dark:bg-slate-800/30 border border-slate-200/70 dark:border-slate-800/60 shadow-xs">
                <div className="w-8 h-8 rounded-[3px] bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Screening Clinics &amp; Pathologists</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                    Rapid first-line triage tool to flag potential sickle crises and provide standardized screening documentation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
