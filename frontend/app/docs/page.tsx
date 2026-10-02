"use client";

import React, { useState, useEffect } from "react";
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
  ArrowRight,
  FileCode,
  Lock,
} from "lucide-react";

export default function DocumentationPage() {
  const [copied, setCopied] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [activeSection, setActiveSection] = useState<string>("overview");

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
    { id: "overview", num: "01", title: "Clinical Context & WSI Pipeline", icon: Microscope },
    { id: "biophysical-invariant", num: "02", title: "The Biophysical Invariant Engine", icon: Compass },
    { id: "optical-micrometry", num: "03", title: "Self-Calibrating Micrometry", icon: Zap },
    { id: "confounder-matrix", num: "04", title: "Confounder Elimination Matrix", icon: Layers },
    { id: "icsh-staging", num: "05", title: "ICSH 2015 Diagnostic Staging", icon: ShieldCheck },
    { id: "ml-benchmarks", num: "06", title: "Model Benchmarks & Validation", icon: Activity },
    { id: "api-reference", num: "07", title: "REST API Specification", icon: Terminal },
    { id: "security-retention", num: "08", title: "Zero-Retention & Privacy", icon: Lock },
  ];

  // IntersectionObserver to dynamically highlight active sticky left nav item
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: 0.1,
      }
    );

    sections.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const apiSnippet = `curl -X POST "https://sicklesight.org/api/analyze" \\
  -H "accept: application/json" \\
  -H "Content-Type: multipart/form-data" \\
  -F "file=@peripheral_smear_wsi.jpg" \\
  -F "magnification=100x" \\
  -F "patient_id=PT-2026-HBSS"`;

  return (
    <div className="min-h-screen relative flex flex-col justify-between text-slate-100 selection:bg-sky-500 selection:text-white font-sans overflow-x-clip">
      
      {/* BRIGHT, SOOTHING, TRANSLUCENT BACKGROUND CANVAS (Gives Glassmorphism True Life) */}
      <div className="fixed inset-0 w-full h-full pointer-events-none -z-10 overflow-hidden bg-[#060913]">
        {/* Soft, continuous slow-motion microscope smear video in background */}
        <video
          autoPlay
          loop
          muted
          playsInline
          src="/hero-bg.mp4"
          className="w-full h-full object-cover opacity-50 scale-105 filter brightness-110 contrast-105"
        />

        {/* Bioluminescent soothing light fields (Cyan, Electric Sky, Vibrant Indigo, Soft Violet) */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[550px] bg-gradient-to-b from-sky-400/35 via-cyan-400/20 to-transparent blur-[140px]" />
        <div className="absolute top-1/3 -left-48 w-[700px] h-[700px] bg-gradient-to-tr from-indigo-500/30 via-blue-500/20 to-transparent blur-[150px]" />
        <div className="absolute top-1/2 -right-48 w-[650px] h-[650px] bg-gradient-to-bl from-cyan-400/30 via-teal-400/20 to-transparent blur-[140px]" />
        <div className="absolute bottom-10 left-1/3 w-[800px] h-[550px] bg-gradient-to-t from-violet-500/25 via-sky-500/20 to-transparent blur-[160px]" />

        {/* Translucent soothing wash so light glows through the liquid glass cards */}
        <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]" />
      </div>

      {/* SECTION 1: HERO (Matching Landing Page Typography & Liquid Glass Pill CTA) */}
      <section className="relative min-h-[85vh] sm:min-h-[90vh] w-full flex flex-col justify-between pt-6 pb-16 sm:pb-24 px-5 sm:px-8 md:px-16 lg:px-20 max-w-7xl mx-auto">
        {/* Floating Liquid-Glass Navbar */}
        <LandingNavbar onOpenAuth={handleOpenAuth} currentPath="/docs" />

        {/* Hero Content (Centered, Smooth Human Typography from Landing Page) */}
        <div className="flex-1 flex flex-col justify-center items-center text-center max-w-4xl mx-auto py-12">
          {/* Subtle Category Pill */}
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full liquid-glass border border-white/20 text-xs font-medium text-white/90 mb-6 shadow-lg">
            <span>SICKLESIGHT</span>
            <span className="text-white/40">&bull;</span>
            <span className="text-sky-300 font-semibold">Technical &amp; Clinical Specification</span>
          </div>

          {/* Heading in Landing Page Font (Plus Jakarta Sans, font-normal, human, elegant) */}
          <h1
            className="text-4xl sm:text-6xl md:text-7xl lg:text-[76px] font-normal leading-[1.06] text-white"
            style={{ letterSpacing: "-0.045em" }}
          >
            Clinical Morphometry
            <br />
            <span className="font-light text-slate-100">
              Without Diagnostic Ambiguity.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-sm sm:text-base md:text-lg font-light text-white/80 max-w-2xl leading-relaxed">
            SickleSight combines biophysical invariant gating with deep computer vision to deliver rapid, 
            clinical-grade erythrocyte classification directly from blood smear imagery.
          </p>

          {/* Landing-Page Signature Liquid-Glass CTA Button with White Circular Arrow */}
          <div className="mt-8 flex items-center justify-center">
            <button
              type="button"
              onClick={() => scrollToSection("overview")}
              className="liquid-glass group rounded-full pl-6 pr-2.5 py-2.5 flex items-center space-x-4 text-white text-sm font-medium hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-xl shadow-black/25"
            >
              <span>Explore Technical Specifications</span>
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-950 transition-transform duration-300 group-hover:translate-x-0.5">
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </div>
            </button>
          </div>
        </div>

        {/* Down Indicator */}
        <div className="flex justify-center opacity-70">
          <span className="text-xs font-light text-white/60 tracking-wider uppercase">
            Scroll to inspect modules &darr;
          </span>
        </div>
      </section>

      {/* SECTION 2: ARCHITECTURAL STATEMENT (Translucent Elevated Liquid Glass) */}
      <section className="relative z-10 px-5 sm:px-8 md:px-16 lg:px-20 max-w-7xl mx-auto w-full -mt-4 mb-16">
        <div className="liquid-glass-elevated rounded-3xl p-8 sm:p-12 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-10">
          {/* Centered Philosophy */}
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <p className="text-lg sm:text-2xl font-light text-white leading-relaxed">
              We craft automated vision tools that move with erythrocyte mechanics, not unconstrained guesswork. 
              Engineered for hematologists, pathologists, and high-throughput diagnostic screening.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => scrollToSection("biophysical-invariant")}
                className="liquid-glass rounded-full px-5 py-2 text-xs font-medium text-white hover:bg-white/10 transition-all flex items-center space-x-2 cursor-pointer border border-white/15"
              >
                <Compass className="w-3.5 h-3.5 text-sky-400" />
                <span>Frenet-Serret Curvature Derivation</span>
              </button>
              <button
                onClick={() => scrollToSection("icsh-staging")}
                className="liquid-glass rounded-full px-5 py-2 text-xs font-medium text-white hover:bg-white/10 transition-all flex items-center space-x-2 cursor-pointer border border-white/15"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>ICSH 2015 Diagnostic Standards</span>
              </button>
            </div>
          </div>

          {/* Luminous Glowing Divider */}
          <div className="flex items-center space-x-3 w-full opacity-60">
            <span className="w-2 h-2 rounded-full bg-sky-400 border border-sky-300 shadow-sm shadow-sky-400/50" />
            <div className="flex-1 h-[1px] bg-gradient-to-r from-sky-400/60 via-white/25 to-sky-400/60" />
            <span className="w-2 h-2 rounded-full bg-sky-400 border border-sky-300 shadow-sm shadow-sky-400/50" />
          </div>

          {/* 2-Column Summary */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Wright-Giemsa Calibrated
              </div>
              <div className="text-sm font-light text-slate-300">
                1000&times; Oil Immersion Optical Resolution
              </div>
              <div className="pt-3">
                <span className="inline-block px-3 py-1.5 text-xs font-medium rounded-full liquid-glass border border-white/15 text-slate-200">
                  Sub-Micron Precision: &le; 1.1 &micro;m
                </span>
              </div>
            </div>

            <div className="md:col-span-8">
              <p className="text-base sm:text-xl font-light text-slate-100 leading-relaxed">
                Most automated blood morphology models fail because they classify cell silhouettes without physics. 
                Overlapping normal erythrocytes, edge artifacts, and rouleaux mimic the sickle contour. 
                SickleSight enforces <strong className="font-semibold text-white">dual-radius osculating circle gating</strong> and 
                convexity defect defense before any classification tier is ever triggered.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: TECHNICAL SPECIFICATIONS (Sticky Left Nav + Scrolling Glass Cards) */}
      <section className="relative z-10 px-5 sm:px-8 md:px-16 lg:px-20 max-w-7xl mx-auto w-full pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          
          {/* Sticky Left Navigation (Desktop) */}
          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)] lg:flex lg:flex-col lg:justify-between space-y-6">
              <div className="space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Specification Index
                </div>
                <h2 className="text-2xl sm:text-3xl font-normal text-white tracking-tight leading-snug">
                  Technical Specifications
                </h2>
                <p className="text-xs font-light text-slate-300 leading-relaxed">
                  Real-time chapter tracking. Select any module to view its mathematical formulation, validation metrics, and clinical thresholds.
                </p>

                {/* Chapter Navigation Buttons */}
                <nav className="space-y-2 pt-2">
                  {sections.map((sec) => {
                    const Icon = sec.icon;
                    const isActive = activeSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        onClick={() => scrollToSection(sec.id)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs transition-all cursor-pointer text-left ${
                          isActive
                            ? "liquid-glass-elevated border border-sky-400/50 text-white bg-white/20 shadow-xl shadow-sky-500/15 font-medium"
                            : "text-white/70 hover:text-white hover:bg-white/10 border border-transparent font-light"
                        }`}
                      >
                        <div className="flex items-center space-x-3 truncate">
                          <span className={`text-[11px] font-semibold ${isActive ? "text-sky-300" : "text-slate-400"}`}>
                            {sec.num}
                          </span>
                          <span className="truncate">{sec.title}</span>
                        </div>
                        <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? "text-sky-300" : "text-white/40"}`} />
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Bottom Sticky CTA */}
              <div className="liquid-glass-elevated p-5 rounded-3xl border border-white/20 space-y-3 shadow-xl backdrop-blur-2xl">
                <div className="text-xs font-medium text-slate-200">
                  Ready to test with your own blood smears?
                </div>
                <Link
                  href="/studio"
                  className="liquid-glass group rounded-full pl-5 pr-2 py-2 flex items-center justify-between text-white text-xs font-medium hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer border border-white/25 shadow-lg"
                >
                  <span>Open Diagnostic Cockpit</span>
                  <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-slate-950">
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                  </div>
                </Link>
              </div>
            </div>
          </aside>

          {/* Right Column: Scrolling Glassmorphism Cards */}
          <article className="lg:col-span-8 space-y-12">
            
            {/* 1. Clinical Context */}
            <section id="overview" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <Microscope className="w-4 h-4 text-sky-400" />
                  <span>Chapter 01 // Clinical Context</span>
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  WSI Pipeline
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                Pathophysiology &amp; Automated Screening Dilemma
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                Sickle Cell Anemia (SCA) is an autosomal recessive hemoglobinopathy resulting from a single nucleotide substitution (Glu6Val) in the &beta;-globin gene (HbS). 
                Under deoxygenated conditions, HbS polymerizes into rigid 14-strand helical filaments, distorting pliable, biconcave discocytes into rigid, sickle-shaped drepanocytes.
              </p>

              <div className="liquid-glass rounded-2xl p-5 border border-white/15 text-xs text-slate-200 space-y-2">
                <strong className="text-sky-300 block font-medium">
                  The Conventional Computer Vision Confounder:
                </strong>
                <p className="font-light leading-relaxed">
                  Traditional computer vision models rely almost exclusively on simple Aspect Ratio (AR &gt; 1.5) and low Circularity. 
                  Consequently, they suffer catastrophic false-positive spikes when encountering overlapping red blood cell doublets (rouleaux formation) and hereditary elliptocytes, 
                  triggering false sickle cell crisis alerts. SickleSight resolves this through biophysical invariant gating.
                </p>
              </div>

              {/* Step Flow */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 text-xs">
                <div className="p-4 rounded-2xl liquid-glass border border-white/15 space-y-1">
                  <div className="text-[10px] text-sky-400 font-semibold uppercase">Step 01</div>
                  <div className="font-medium text-white text-sm">Smear Ingestion</div>
                  <div className="text-[11px] font-light text-slate-300">1000&times; oil immersion WSI image standardization.</div>
                </div>
                <div className="p-4 rounded-2xl liquid-glass border border-white/15 space-y-1">
                  <div className="text-[10px] text-sky-400 font-semibold uppercase">Step 02</div>
                  <div className="font-medium text-white text-sm">Distance Transform</div>
                  <div className="text-[11px] font-light text-slate-300">Marker-controlled watershed cell separation.</div>
                </div>
                <div className="p-4 rounded-2xl liquid-glass border border-white/15 space-y-1">
                  <div className="text-[10px] text-sky-400 font-semibold uppercase">Step 03</div>
                  <div className="font-medium text-white text-sm">Biophysical Gating</div>
                  <div className="text-[11px] font-light text-slate-300">Tip curvature calculation &amp; doublet rejection.</div>
                </div>
              </div>
            </section>

            {/* 2. Biophysical Invariant Engine */}
            <section id="biophysical-invariant" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <Compass className="w-4 h-4 text-sky-400" />
                  <span>Chapter 02 // Biophysical Invariant Engine</span>
                </div>
                <span className="text-[11px] font-semibold text-rose-300">
                  R_tip &le; 1.1 &micro;m
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                Discrete Frenet-Serret Curvature Derivation
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                Polymerized deoxygenated HbS fibers physically protrude into the erythrocyte membrane, creating acute, sharp spicules at the cell poles. 
                In contrast, normal, elliptocytic, or overlapping cells are governed by fluid membrane surface tension, which enforces a minimum radius of curvature (R &gt; 1.8 &micro;m).
              </p>

              {/* Math Formula Card */}
              <div className="p-6 rounded-2xl liquid-glass border border-white/20 text-center space-y-3 shadow-inner">
                <div className="text-base sm:text-xl font-medium text-sky-300 tracking-wider">
                  &kappa;(s) = |x&apos;(s)y&apos;&apos;(s) - y&apos;(s)x&apos;&apos;(s)| / (x&apos;(s)&sup2; + y&apos;(s)&sup2;)^(3/2)
                </div>
                <div className="text-sm sm:text-base font-semibold text-white">
                  R_tip = 1 / &kappa;_max &le; 1.1 &micro;m
                </div>
                <p className="text-xs font-light text-slate-300 max-w-md mx-auto leading-relaxed">
                  Discrete Frenet-Serret contour curvature evaluated over 24-point cubic spline boundary segments with sub-pixel interpolation.
                </p>
              </div>

              <div className="space-y-2 text-xs font-light text-slate-200">
                <p>&bull; <strong className="font-medium text-white">Acute Pole Validation:</strong> If the candidate cell has an elongation index &gt; 1.6 but both pole radii exceed 1.4 &micro;m, the cell is demoted to an elliptocyte.</p>
                <p>&bull; <strong className="font-medium text-white">Multi-Convexity Doublet Defense:</strong> True drepanocytes possess exactly one major concave arc. Overlapping RBC pairs exhibit dual convexity defects, immediately rejecting them before classification.</p>
              </div>
            </section>

            {/* 3. Optical Micrometry */}
            <section id="optical-micrometry" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <Zap className="w-4 h-4 text-sky-400" />
                  <span>Chapter 03 // Self-Calibrating Micrometry</span>
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  Magnification Invariant
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                Self-Calibrating Optical Micrometry
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                Digital blood smear images originate from disparate microscope cameras, sensor pitch dimensions, and objective lenses (40&times;, 60&times; oil, 100&times; oil). 
                To calculate metric physical measurements (&micro;m) without requiring a physical stage micrometer calibration slide, SickleSight features an automatic internal calibrator:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                <div className="liquid-glass p-4 rounded-2xl border border-white/15 space-y-1">
                  <span className="text-slate-400 block text-[10px] font-medium uppercase">Reference Standard</span>
                  <span className="text-base font-medium text-white">7.5 &micro;m &plusmn; 0.3</span>
                  <p className="text-[11px] font-light text-slate-300">Normal human discocyte diameter (ICSH).</p>
                </div>
                <div className="liquid-glass p-4 rounded-2xl border border-white/15 space-y-1">
                  <span className="text-slate-400 block text-[10px] font-medium uppercase">Sampling Population</span>
                  <span className="text-base font-medium text-sky-300">Median Discocytes</span>
                  <p className="text-[11px] font-light text-slate-300">Robust against microcytic outliers.</p>
                </div>
                <div className="liquid-glass p-4 rounded-2xl border border-white/15 space-y-1">
                  <span className="text-slate-400 block text-[10px] font-medium uppercase">Scale Factor</span>
                  <span className="text-base font-medium text-sky-300">s = 7.5 / D_median</span>
                  <p className="text-[11px] font-light text-slate-300">Auto-applied to tip curvature radii.</p>
                </div>
              </div>
            </section>

            {/* 4. Confounder Elimination Matrix */}
            <section id="confounder-matrix" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <span>Chapter 04 // Confounder Elimination Matrix</span>
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  4-Color Mask
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                Taxonomic Confounder Resolution
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                The visual segmentation engine produces a 4-color mask that resolves each erythrocyte into four distinct taxonomic buckets:
              </p>

              <div className="overflow-x-auto rounded-2xl border border-white/15 liquid-glass">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-white/10 text-white font-medium">
                    <tr>
                      <th className="p-4">Taxon / Class</th>
                      <th className="p-4">Morphology</th>
                      <th className="p-4">Biophysical Discriminator</th>
                      <th className="p-4">Clinical Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-200 font-light">
                    <tr className="hover:bg-white/10 transition-colors">
                      <td className="p-4 font-medium text-emerald-400 flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block shadow-sm shadow-emerald-400/50" />
                        <span>Discocyte (Normal)</span>
                      </td>
                      <td className="p-4">Biconcave round disc</td>
                      <td className="p-4">Circularity &ge; 0.85, Central Pallor ~32%</td>
                      <td className="p-4">Baseline Normal Count</td>
                    </tr>
                    <tr className="hover:bg-white/10 transition-colors">
                      <td className="p-4 font-medium text-rose-400 flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block shadow-sm shadow-rose-400/50" />
                        <span>Drepanocyte (Sickle)</span>
                      </td>
                      <td className="p-4">Crescent / sickle spicule</td>
                      <td className="p-4">R_tip &le; 1.1 &micro;m, Curvature &gt; 1.4</td>
                      <td className="p-4">Sickling Index Numerator</td>
                    </tr>
                    <tr className="hover:bg-white/10 transition-colors">
                      <td className="p-4 font-medium text-amber-400 flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block shadow-sm shadow-amber-400/50" />
                        <span>Overlapping Doublet</span>
                      </td>
                      <td className="p-4">Aggregated RBC pair</td>
                      <td className="p-4">Convexity Defect &gt; 0.18, Dual Centroids</td>
                      <td className="p-4">Filtered (Confounder Defense)</td>
                    </tr>
                    <tr className="hover:bg-white/10 transition-colors">
                      <td className="p-4 font-medium text-sky-400 flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block shadow-sm shadow-sky-400/50" />
                        <span>Elliptocyte / Ovalocyte</span>
                      </td>
                      <td className="p-4">Smooth oval / rod shape</td>
                      <td className="p-4">High AR, but R_tip &gt; 1.8 &micro;m (blunt)</td>
                      <td className="p-4">Differential Diagnosis Flag</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. ICSH 2015 Tiered Staging */}
            <section id="icsh-staging" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <ShieldCheck className="w-4 h-4 text-sky-400" />
                  <span>Chapter 05 // ICSH 2015 Protocol</span>
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  Clinical Standards
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                ICSH 2015 Tiered Staging Protocol
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                In concordance with the International Council for Standardization in Haematology (ICSH) 2015 recommendations for red blood cell morphology grading, 
                the sickling percentage is staged into four clinical severity tiers:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-5 rounded-2xl border border-white/15 liquid-glass space-y-2">
                  <div className="font-medium text-emerald-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>Grade 0 // Normal (&lt; 1.0%)</span>
                  </div>
                  <p className="font-light text-slate-200 leading-relaxed">
                    Normal peripheral morphology. Occasional artifactual poikilocyte; HbS polymer sickle crisis ruled out.
                  </p>
                </div>
                <div className="p-5 rounded-2xl border border-white/15 liquid-glass space-y-2">
                  <div className="font-medium text-amber-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span>Grade 1+ // Mild Sickling (1.0% - 4.9%)</span>
                  </div>
                  <p className="font-light text-slate-200 leading-relaxed">
                    Low frequency of irreversible drepanocytes. Consistent with Sickle Cell Trait (HbAS) or early sickling phase.
                  </p>
                </div>
                <div className="p-5 rounded-2xl border border-white/15 liquid-glass space-y-2">
                  <div className="font-medium text-orange-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-orange-400" />
                    <span>Grade 2+ // Moderate Sickling (5.0% - 19.9%)</span>
                  </div>
                  <p className="font-light text-slate-200 leading-relaxed">
                    Definitive drepanocytosis observed. High suspicion of Hemoglobin SS or SC disease under active metabolic stress.
                  </p>
                </div>
                <div className="p-5 rounded-2xl border border-white/15 liquid-glass space-y-2">
                  <div className="font-medium text-rose-400 text-sm flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span>Grade 3+ // Severe Sickle Crisis (&ge; 20.0%)</span>
                  </div>
                  <p className="font-light text-slate-200 leading-relaxed">
                    Acute Vaso-Occlusive Crisis (VOC). Massive erythrocyte sickling with high risk of microvascular occlusion.
                  </p>
                </div>
              </div>
            </section>

            {/* 6. ML Benchmarks */}
            <section id="ml-benchmarks" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <Activity className="w-4 h-4 text-sky-400" />
                  <span>Chapter 06 // Validation</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-300">
                  95.98% Sensitivity
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                Model Benchmarks &amp; Stratified Validation
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                The core classification architecture utilizes a gradient-boosted decision tree ensemble (LightGBM) trained on 28 engineered morphological, textural, and chromatic features:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                <div className="liquid-glass p-4 rounded-2xl border border-white/15">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Balanced Acc</span>
                  <span className="text-2xl font-normal text-white">90.18%</span>
                </div>
                <div className="liquid-glass p-4 rounded-2xl border border-white/15">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Drepanocyte Sens</span>
                  <span className="text-2xl font-normal text-emerald-400">95.98%</span>
                </div>
                <div className="liquid-glass p-4 rounded-2xl border border-white/15">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Inference Latency</span>
                  <span className="text-2xl font-normal text-sky-300">&lt; 120ms</span>
                </div>
                <div className="liquid-glass p-4 rounded-2xl border border-white/15">
                  <span className="text-[10px] text-slate-400 uppercase block mb-1">Cross-Validation</span>
                  <span className="text-2xl font-normal text-white">5-Fold</span>
                </div>
              </div>
            </section>

            {/* 7. REST API */}
            <section id="api-reference" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <Terminal className="w-4 h-4 text-sky-400" />
                  <span>Chapter 07 // Integration</span>
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  POST /api/analyze
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                REST API Integration
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                SickleSight exposes a production-ready FastAPI endpoint for automated laboratory information systems (LIS) and digital slide scanner integration:
              </p>

              {/* Code Snippet Box */}
              <div className="relative rounded-2xl overflow-hidden liquid-glass border border-white/20 p-4 sm:p-5 text-xs shadow-inner">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10 text-slate-300">
                  <div className="flex items-center space-x-2">
                    <FileCode className="w-3.5 h-3.5 text-sky-400" />
                    <span className="text-[11px] font-medium text-slate-200">cURL Request Example</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(apiSnippet, "curl")}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full liquid-glass border border-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
                  >
                    {copied === "curl" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="text-[11px] font-medium">{copied === "curl" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto text-[11px] leading-relaxed text-sky-200 font-mono">
                  {apiSnippet}
                </pre>
              </div>
            </section>

            {/* 8. Zero-Retention Security */}
            <section id="security-retention" className="scroll-mt-28 liquid-glass-elevated rounded-3xl p-6 sm:p-10 border border-white/20 shadow-2xl backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-sky-300">
                  <Lock className="w-4 h-4 text-sky-400" />
                  <span>Chapter 08 // Compliance</span>
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  HIPAA &bull; GDPR
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
                Zero-Retention Security &amp; Ephemeral Architecture
              </h3>

              <p className="text-sm sm:text-base font-light text-slate-100 leading-relaxed">
                To guarantee full compliance with HIPAA, GDPR, and medical confidentiality standards, SickleSight enforces an automated <strong className="font-medium text-white">24-hour Ephemeral TTL</strong>.
              </p>

              <div className="space-y-2.5 text-xs font-light text-slate-200">
                <p>&bull; <strong className="font-medium text-white">Automatic Purge:</strong> Uploaded blood smear images stored in Supabase Storage buckets are automatically deleted 24 hours after processing.</p>
                <p>&bull; <strong className="font-medium text-white">Database Record Expiry:</strong> All clinical records and segmentation telemetry records in the PostgreSQL database are purged via hourly background cron jobs.</p>
                <p>&bull; <strong className="font-medium text-white">Immediate Export:</strong> Clinicians are prompted to print or archive their ICSH-standardized laboratory report before the expiration threshold.</p>
              </div>
            </section>
          </article>
        </div>
      </section>

      {/* Global Footer */}
      <footer className="w-full border-t border-white/10 bg-slate-950/60 backdrop-blur-xl py-6 px-5 sm:px-8 text-center text-xs font-light text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SICKLESIGHT &bull; Wright-Giemsa Calibrated &bull; For Investigational &amp; Screening Use Only</span>
          <span className="text-[11px] text-slate-500 font-light">
            Pathologist Review &amp; Confirmation Required
          </span>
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
