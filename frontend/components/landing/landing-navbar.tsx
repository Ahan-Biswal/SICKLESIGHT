"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, CircleUserRound, Menu, X } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface LandingNavbarProps {
  onOpenAuth: (mode: "login" | "register") => void;
  onLaunchStudio?: () => void;
  currentPath?: string;
}

export const LandingNavbar = ({ onOpenAuth, onLaunchStudio, currentPath = "/docs" }: LandingNavbarProps) => {
  const [session, setSession] = useState<{
    id?: string;
    email?: string;
    name?: string;
    organization?: string;
  } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const checkSession = () => {
      try {
        const stored = localStorage.getItem("clinical_session");
        if (stored) {
          setSession(JSON.parse(stored));
        } else {
          setSession(null);
        }
      } catch (e) {
        setSession(null);
      }
    };

    checkSession();
    window.addEventListener("storage", checkSession);

    let authSubscription: { unsubscribe: () => void } | null = null;

    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
        if (s?.user) {
          const meta = s.user.user_metadata || {};
          const userSession = {
            id: s.user.id,
            email: s.user.email,
            name: meta.full_name || s.user.email?.split("@")[0] || "User",
            organization: meta.organization || "Clinical Pathology Suite",
          };
          setSession(userSession);
          localStorage.setItem("clinical_session", JSON.stringify(userSession));
        } else if (event === "SIGNED_OUT") {
          setSession(null);
          localStorage.removeItem("clinical_session");
        }
      });
      authSubscription = subscription;
    }

    return () => {
      window.removeEventListener("storage", checkSession);
      authSubscription?.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem("clinical_session");
    setSession(null);
  };

  const handleAccountClick = () => {
    if (session) {
      if (onLaunchStudio) onLaunchStudio();
    } else {
      onOpenAuth("login");
    }
  };

  return (
    <header className="relative z-50 w-full flex items-center justify-between py-2 transition-all">
      {/* Brand: Clean text-only SICKLESIGHT */}
      <Link
        href="/"
        className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white font-telemetry hover:opacity-90 transition-opacity"
      >
        SICKLESIGHT
      </Link>

      {/* Center: Floating Liquid-Glass Pill Navigation (Desktop Only) */}
      <nav className="hidden md:flex liquid-glass rounded-full px-8 py-3 items-center space-x-8 text-sm font-medium">
        <Link
          href="/"
          className={`transition-opacity ${
            currentPath === "/" ? "text-white font-semibold" : "text-white/70 hover:text-white"
          }`}
        >
          Overview
        </Link>
        <Link
          href="/studio"
          className={`transition-opacity ${
            currentPath === "/studio" ? "text-white font-semibold" : "text-white/70 hover:text-white"
          }`}
        >
          Diagnostic Cockpit
        </Link>
        <Link
          href="/docs"
          className={`transition-opacity ${
            currentPath === "/docs" ? "text-white font-semibold" : "text-white/70 hover:text-white"
          }`}
        >
          Documentation
        </Link>
      </nav>

      {/* Right (Desktop): Liquid-Glass Account Chip */}
      <div className="hidden md:flex items-center space-x-3 shrink-0">
        {session ? (
          <div className="liquid-glass rounded-full px-4 py-2 flex items-center space-x-2 text-xs font-medium text-white shadow-lg">
            <CircleUserRound className="w-4 h-4 text-sky-400" strokeWidth={1.8} />
            <span className="truncate max-w-[110px]">{session.name}</span>
            <div className="w-[1px] h-3.5 bg-white/20 mx-1" />
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              className="text-white/50 hover:text-rose-400 transition-colors cursor-pointer p-0.5"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleAccountClick}
            className="liquid-glass rounded-full px-5 py-2 text-xs font-medium uppercase tracking-wider text-white hover:bg-white/10 transition-all cursor-pointer shadow-lg"
          >
            Lab Login
          </button>
        )}
      </div>

      {/* Right (Mobile): Liquid-glass menu toggle button */}
      <button
        type="button"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
        className="md:hidden liquid-glass h-10 w-10 rounded-full flex items-center justify-center text-white z-50 cursor-pointer"
      >
        <div className="relative w-5 h-5 flex items-center justify-center">
          <Menu
            className={`w-5 h-5 absolute transition-all duration-300 ${
              mobileMenuOpen ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
            }`}
          />
          <X
            className={`w-5 h-5 absolute transition-all duration-300 ${
              mobileMenuOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
            }`}
          />
        </div>
      </button>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 z-40 md:hidden bg-slate-950/90 backdrop-blur-2xl flex flex-col justify-center items-center px-8 transition-opacity duration-300 ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <nav
          className={`flex flex-col items-center gap-7 transition-transform duration-300 ${
            mobileMenuOpen ? "translate-y-0" : "-translate-y-6"
          }`}
        >
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="text-2xl font-light text-white hover:opacity-80 transition-opacity"
          >
            Overview
          </Link>
          <Link
            href="/studio"
            onClick={() => setMobileMenuOpen(false)}
            className="text-2xl font-light text-white/80 hover:text-white transition-opacity"
          >
            Diagnostic Cockpit
          </Link>
          <Link
            href="/docs"
            onClick={() => setMobileMenuOpen(false)}
            className="text-2xl font-medium text-white hover:text-white transition-opacity"
          >
            Documentation
          </Link>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleAccountClick();
            }}
            className="liquid-glass rounded-full px-6 py-2.5 mt-4 text-sm font-medium text-white flex items-center space-x-2"
          >
            <CircleUserRound className="w-4 h-4 text-sky-400" strokeWidth={1.8} />
            <span>{session ? session.name : "Lab Login"}</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
