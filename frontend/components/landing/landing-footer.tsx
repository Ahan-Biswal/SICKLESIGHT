"use client";

import React from "react";
import Link from "next/link";
import { Microscope } from "lucide-react";

export const LandingFooter = () => {
  return (
    <footer className="border-t border-slate-300 dark:border-slate-800 bg-white/70 dark:bg-slate-950/70 py-6 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-6 h-6 rounded-none bg-sky-600 flex items-center justify-center text-white">
            <Microscope className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-black uppercase text-slate-900 dark:text-white">
            Sickle<span className="text-sky-600 dark:text-sky-400">Sight</span>
          </span>
          <span className="text-[11px] text-slate-400">| Clinical Hematology Vision</span>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center max-w-md">
          Research & Clinical Screening Platform. Morphology classifications must be verified by licensed pathologists.
        </p>

        <div className="flex items-center space-x-5 text-[11px] text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider font-telemetry">
          <Link href="/docs" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
            Documentation
          </Link>
          <Link href="/studio" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
            Diagnostic Studio
          </Link>
          <a href="#login" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
            Credentials
          </a>
        </div>
      </div>
    </footer>
  );
};
