"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, CircleUserRound } from "lucide-react";
import { AnimatedThemeToggler } from "@/components/magicui/animated-theme-toggler";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface LandingNavbarProps {
  onOpenAuth: (mode: "login" | "register") => void;
  onLaunchStudio?: () => void;
}

export const LandingNavbar = ({ onOpenAuth, onLaunchStudio }: LandingNavbarProps) => {
  const [session, setSession] = useState<{
    id?: string;
    email?: string;
    name?: string;
    organization?: string;
  } | null>(null);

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

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-slate-950/70 backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand: Clean text-only SICKLESIGHT */}
        <Link
          href="/"
          className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white font-telemetry hover:opacity-90 transition-opacity"
        >
          SICKLESIGHT
        </Link>

        {/* Center: Liquid-glass rounded-full pill */}
        <nav className="hidden md:flex liquid-glass rounded-full px-8 py-2.5 items-center space-x-8 text-sm font-medium">
          <Link
            href="/"
            className="text-white hover:text-white transition-opacity font-semibold"
          >
            Overview
          </Link>
          <Link
            href="/studio"
            className="text-white/70 hover:text-white transition-opacity"
          >
            Diagnostic Cockpit
          </Link>
          <Link
            href="/docs"
            className="text-white/70 hover:text-white transition-opacity"
          >
            Documentation
          </Link>
        </nav>

        {/* Right: Liquid-glass user session / sign in button + theme toggler */}
        <div className="flex items-center space-x-3 shrink-0">
          <AnimatedThemeToggler />

          {session ? (
            <div className="liquid-glass rounded-full px-3.5 py-1.5 flex items-center space-x-2 text-xs font-bold text-white shadow-xs">
              <CircleUserRound className="w-4 h-4 text-sky-400" strokeWidth={1.8} />
              <span className="truncate max-w-[110px]">{session.name}</span>
              <div className="w-[1px] h-3.5 bg-white/20 mx-0.5" />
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
              onClick={() => onOpenAuth("login")}
              className="liquid-glass rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 transition-all cursor-pointer shadow-xs"
            >
              Lab Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
