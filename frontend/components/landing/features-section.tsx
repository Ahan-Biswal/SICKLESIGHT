"use client";

import React from "react";
import { Microscope, Layers, FileText, CheckCircle, Cpu, Zap, Shield, Database } from "lucide-react";

export const FeaturesSection = () => {
  return (
    <section id="features" className="py-20 bg-slate-50/60 dark:bg-slate-900/40 border-t border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-xs font-black uppercase tracking-widest text-sky-600 dark:text-sky-400 mb-2">
            Clinical Capabilities
          </h2>
          <h3 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Engineered for Precision Hematology & Cytopathology
          </h3>
          <p className="mt-4 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            SickleSight combines modern object detection with ensemble morphologic classification
            to eliminate diagnostic bottlenecking and human inter-observer variability.
          </p>
        </div>

        {/* 3 Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {/* Card 1 */}
          <div className="p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 group">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Microscope className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white mb-2">
              Single-Cell Detection & Segmentation
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Rapid identification and bounding of individual erythrocytes across microscopic field-of-views (FOV), categorizing normocytes, sickle cells (drepanocytes), and atypical variants.
            </p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-sky-500 flex-shrink-0" />
                <span>Interactive confidence threshold calibration</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-sky-500 flex-shrink-0" />
                <span>Morphologic class breakdown visualization</span>
              </li>
            </ul>
          </div>

          {/* Card 2 */}
          <div className="p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 group">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Layers className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white mb-2">
              High-Throughput Batch Intake
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Process dozens of patient smears simultaneously. Features bulk clinical tagging for multi-FOV patient slides, zero synthetic placeholder IDs, and slide zoom lightbox inspector.
            </p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>Dual-tier bulk & inline row tagging</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>Pre-execution validation prevents unassigned runs</span>
              </li>
            </ul>
          </div>

          {/* Card 3 */}
          <div className="p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 group">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <FileText className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white mb-2">
              Clinical Diagnostic PDF Reports
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Instant generation of laboratory-grade screening summaries with calculated Sickling Indices, clinical impressions, follow-up recommendations, and CSV aggregate exports.
            </p>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                <span>Formatted for laboratory print & EMR records</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                <span>Batch CSV export for research & statistical analysis</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Model Architecture & Specs Banner */}
        <div id="architecture" className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-950 text-white border border-slate-800 shadow-2xl relative overflow-hidden">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-semibold mb-4">
                <Cpu className="w-3.5 h-3.5" />
                <span>SickleSight Vision Architecture</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight mb-4">
                Deep Learning Model Specifications
              </h3>
              <p className="text-slate-400 text-xs sm:text-sm leading-relaxed mb-6">
                SickleSight integrates fine-tuned computer vision encoders optimized on standardized Giemsa and Leishman stained peripheral blood smears. Output features feed an ensemble classifier calculating both morphology prevalence and aggregate sickle severity index.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <div className="text-xs text-slate-400">Inference Engine</div>
                  <div className="text-sm font-bold text-sky-400">PyTorch + YOLOv8 Vision</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <div className="text-xs text-slate-400">Resolution Input</div>
                  <div className="text-sm font-bold text-sky-400">Up to 4K Microscopy FOV</div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 flex items-start space-x-4">
                <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 mt-1">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-white">Supabase Free-Tier Architecture</h5>
                  <p className="text-xs text-slate-400 mt-1">
                    Integrated PostgreSQL database with automatic 24-hour auto-purge schedule (`pg_cron`) ensuring zero patient data footprint.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 flex items-start space-x-4">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 mt-1">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-white">Clinical Integrity Guarantee</h5>
                  <p className="text-xs text-slate-400 mt-1">
                    Eliminates fabricated IDs, requires physician sign-off, and formats all outputs for reproducible diagnostic validation.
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
