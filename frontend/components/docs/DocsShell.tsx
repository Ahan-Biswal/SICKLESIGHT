"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Microscope,
  ListChecks,
  Shapes,
  FileText,
  Layers,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { ClinicalNavbar } from "@/components/studio/ClinicalNavbar";
import { AuthModal } from "@/components/landing/auth-modal";

const iconMap = {
  microscope: Microscope,
  steps: ListChecks,
  shapes: Shapes,
  file: FileText,
  layers: Layers,
  shield: ShieldCheck,
} as const;

export interface DocsSectionItem {
  id: string;
  num: string;
  title: string;
  iconKey: keyof typeof iconMap;
}

export function DocsShell({
  sections,
  children,
}: {
  sections: DocsSectionItem[];
  children: React.ReactNode;
}) {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [activeSection, setActiveSection] = useState<string>(sections[0]?.id || "overview");

  const handleOpenAuth = (mode: "login" | "register") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0.1 }
    );
    sections.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      <ClinicalNavbar onOpenAuth={handleOpenAuth} currentPath="/docs" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              User Guide
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              How SickleSight Works
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              A plain-language walkthrough of the blood smear screening process, how red blood cells
              are reviewed, and how to read your screening report.
            </p>
          </div>
          <Link
            href="/studio"
            className="px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center space-x-2 shrink-0 w-fit transition-colors"
          >
            <span>Open Screening Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-2">
                Guide Topics
              </div>
              <nav className="space-y-1">
                {sections.map((sec) => {
                  const Icon = iconMap[sec.iconKey];
                  const isActive = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() =>
                        document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth", block: "start" })
                      }
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                        isActive
                          ? "bg-sky-50 text-sky-900 font-semibold border border-sky-200"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono text-[11px] text-slate-400 mr-2">{sec.num}</span>
                        {sec.title}
                      </span>
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-sky-600" : "text-slate-400"}`} />
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          <article className="lg:col-span-8 space-y-6">{children}</article>
        </div>
      </main>

      <footer className="w-full border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SickleSight is a visual screening aid and does not replace a full medical diagnosis. Any positive or uncertain result should be reviewed by a qualified healthcare professional alongside standard blood tests (such as hemoglobin electrophoresis or HPLC).</span>
          <span>Pathologist Review &amp; Confirmation Required</span>
        </div>
      </footer>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authModalMode}
      />
    </div>
  );
}
