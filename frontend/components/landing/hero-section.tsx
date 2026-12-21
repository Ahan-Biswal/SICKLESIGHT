"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CircleUserRound,
  Menu,
  X,
} from "lucide-react";

const subscribeViewport = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};

const getCanPlayVideo = () => {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return (
    window.innerWidth >= 768 &&
    conn?.saveData !== true &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
};

interface HeroSectionProps {
  onEnterStudio: () => void;
  onOpenAuth?: (mode: "login" | "register") => void;
}

export const HeroSection = ({ onEnterStudio, onOpenAuth }: HeroSectionProps) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const shouldPlayVideo = useSyncExternalStore(subscribeViewport, getCanPlayVideo, () => false);
  const [session, setSession] = useState<{ name: string } | null>(null);

  useEffect(() => {
    const checkSession = () => {
      try {
        const stored = localStorage.getItem("clinical_session");
        if (stored) {
          setSession(JSON.parse(stored));
        } else {
          setSession(null);
        }
      } catch {
        setSession(null);
      }
    };
    checkSession();
    window.addEventListener("storage", checkSession);
    return () => window.removeEventListener("storage", checkSession);
  }, []);

  const handleAccountClick = () => {
    if (session) {
      onEnterStudio();
    } else if (onOpenAuth) {
      onOpenAuth("login");
    } else {
      onEnterStudio();
    }
  };

  return (
    <section className="relative w-full min-h-dvh overflow-hidden flex flex-col justify-between select-none">
      {/* Instant LCP poster backdrop (serves mobile, Save-Data, and reduced-motion users) */}
      <Image
        src="/hero-poster.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover pointer-events-none z-0"
      />
      {shouldPlayVideo && (
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster="/hero-poster.jpg"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
          src="/hero-bg.mp4"
        />
      )}

      {/* Atmospheric Vignette & Contrast Overlay */}
      <div className="absolute inset-0 bg-radial from-transparent via-slate-950/35 to-slate-950/80 pointer-events-none z-0" />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/25 to-slate-950/60 pointer-events-none z-0" />

      {/* NAVIGATION (z-20, top) */}
      <header className="relative z-20 flex items-center justify-between px-5 pt-6 sm:px-8 sm:pt-8 md:px-16 lg:px-20 w-full">
        {/* Left: New Eye + Sickle Logo & Brand Name */}
        <Link
          href="/"
          className="inline-flex items-center space-x-2.5 hover:opacity-90 transition-opacity"
        >
          <span className="inline-flex items-center justify-center rounded-lg bg-[#FAF8F5] p-1 shadow-sm">
            <Image src="/logo.svg" alt="SickleSight" width={32} height={24} className="shrink-0" />
          </span>
          <span className="text-xl sm:text-2xl font-black uppercase tracking-tight font-telemetry leading-none">
            <span className="text-[#FB7185]">SICKLE</span>
            <span className="text-white">SIGHT</span>
          </span>
        </Link>

        {/* Center: Liquid-glass pill navigation (desktop only) */}
        <nav className="hidden md:flex liquid-glass rounded-full px-8 py-3 items-center space-x-8 text-sm font-medium">
          <Link
            href="/"
            className="text-white hover:text-white transition-opacity font-semibold"
          >
            Overview
          </Link>
          <Link
            href="/docs"
            className="text-white/70 hover:text-white transition-opacity"
          >
            Documentation
          </Link>
        </nav>

        {/* Right (Desktop): Liquid-glass Account Chip */}
        <div className="hidden md:flex items-center space-x-3">
          <button
            type="button"
            onClick={handleAccountClick}
            className="liquid-glass rounded-full px-4 py-2 flex items-center space-x-2 text-white/90 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            title={session ? `Signed in as ${session.name}` : "Sign In / Enter Studio"}
          >
            <CircleUserRound className="w-4 h-4 text-white/80" strokeWidth={1.7} />
            <span className="text-xs font-medium truncate max-w-[120px]">
              {session ? session.name : "Account"}
            </span>
          </button>
        </div>

        {/* Right (Mobile): Liquid-glass menu toggle button */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="md:hidden liquid-glass h-10 w-10 rounded-full flex items-center justify-center text-white z-50 cursor-pointer"
        >
          <div className="relative w-5 h-5 flex items-center justify-center">
            <Menu
              className={`w-5 h-5 absolute transition-all duration-300 ${
                menuOpen ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
              }`}
            />
            <X
              className={`w-5 h-5 absolute transition-all duration-300 ${
                menuOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
              }`}
            />
          </div>
        </button>
      </header>

      {/* MOBILE MENU OVERLAY (z-30, fixed inset-0, md:hidden) */}
      <div
        className={`fixed inset-0 z-30 md:hidden bg-slate-950/85 backdrop-blur-xl flex flex-col justify-center items-center px-8 transition-opacity duration-300 ${
          menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <nav
          className={`flex flex-col items-center gap-7 transition-transform duration-300 ${
            menuOpen ? "translate-y-0" : "-translate-y-6"
          }`}
        >
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="text-2xl font-medium text-white hover:opacity-80 transition-opacity"
          >
            Overview
          </Link>
          <Link
            href="/docs"
            onClick={() => setMenuOpen(false)}
            className="text-2xl font-medium text-white/80 hover:text-white transition-opacity"
          >
            Documentation
          </Link>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              handleAccountClick();
            }}
            className="liquid-glass rounded-full px-6 py-2.5 mt-4 text-sm font-medium text-white flex items-center space-x-2"
          >
            <CircleUserRound className="w-4 h-4 text-white/80" strokeWidth={1.5} />
            <span>{session ? session.name : "Account"}</span>
          </button>
        </nav>
      </div>

      {/* MAIN CONTENT (z-10) */}
      <main
        className={`relative z-10 flex-1 flex flex-col justify-center px-5 sm:px-8 md:px-16 lg:px-20 max-w-4xl transition-opacity duration-300 ${
          menuOpen ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {/* Heading */}
        <h1
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-normal leading-[1.05] text-white"
          style={{ letterSpacing: "-0.045em" }}
        >
          From Microscope Lens
          <br />
          To Instant Diagnosis.
        </h1>

        {/* Subtitle */}
        <p className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg font-light text-white/70 max-w-2xl leading-relaxed">
          Automated peripheral blood smear morphotriage. Screen drepanocytes, exclude overlapping cell clusters, and stage sickle crisis severity in seconds.
        </p>

        {/* CTA Button (Liquid Glass) */}
        <div>
          <button
            type="button"
            onClick={onEnterStudio}
            className="liquid-glass rounded-full px-7 py-3.5 mt-7 sm:mt-8 text-sm font-medium text-white transition duration-300 hover:bg-white/10 inline-flex items-center space-x-2.5 group cursor-pointer shadow-xl w-fit"
          >
            <span>Launch Screening Model</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
      </main>

      {/* FOOTER ACCENT (z-10, clean baseline) */}
      <footer className="relative z-10 px-5 pb-6 sm:px-8 sm:pb-8 md:px-16 lg:px-20 w-full flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-telemetry text-white/40">
        <span>100&times; &amp; 40&times; OPTICS</span>
        <span className="hidden sm:inline">FOR INVESTIGATIONAL &amp; SCREENING USE &bull; PATHOLOGIST REVIEW REQUIRED</span>
      </footer>
    </section>
  );
};
