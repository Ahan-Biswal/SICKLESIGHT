"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LogOut, CircleUserRound, Menu, X } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface ClinicalNavbarProps {
  onOpenAuth: (mode: "login" | "register") => void;
  currentPath?: "/studio" | "/docs";
}

export function ClinicalNavbar({ onOpenAuth, currentPath = "/studio" }: ClinicalNavbarProps) {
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
        setSession(stored ? JSON.parse(stored) : null);
      } catch {
        setSession(null);
      }
    };

    checkSession();
    window.addEventListener("storage", checkSession);

    let authSubscription: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, s) => {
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
    <header className="sticky top-0 z-40 w-full bg-[#FAF8F5]/95 backdrop-blur border-b border-[#DFD9CE] no-print shrink-0">
      <div className="max-w-full mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <Link
            href="/"
            className="flex items-center space-x-2 hover:opacity-85 transition-opacity"
          >
            <Image src="/logo.svg" alt="SickleSight" width={36} height={27} className="shrink-0" />
            <span className="text-[17px] font-extrabold tracking-tight leading-none select-none">
              <span className="text-[#A2102D]">SICKLE</span>
              <span className="text-[#0B2038]">SIGHT</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center space-x-1 text-sm">
            <Link
              href="/"
              className="px-3 py-1.5 rounded-md text-[#6B5B54] hover:text-[#2C221E] hover:bg-[#EFECE6] transition-colors"
            >
              Overview
            </Link>
            <Link
              href="/studio"
              className={`px-3 py-1.5 rounded-md transition-colors ${
                currentPath === "/studio"
                  ? "bg-[#EFECE6] text-[#2C221E] font-semibold"
                  : "text-[#6B5B54] hover:text-[#2C221E] hover:bg-[#EFECE6]"
              }`}
            >
              Diagnostic Studio
            </Link>
            <Link
              href="/docs"
              className={`px-3 py-1.5 rounded-md transition-colors ${
                currentPath === "/docs"
                  ? "bg-[#EFECE6] text-[#2C221E] font-semibold"
                  : "text-[#6B5B54] hover:text-[#2C221E] hover:bg-[#EFECE6]"
              }`}
            >
              Documentation
            </Link>
          </nav>
        </div>

        <div className="hidden md:flex items-center space-x-3">
          {session ? (
            <div className="flex items-center space-x-2.5 px-3 py-1.5 rounded-lg border border-[#DFD9CE] bg-[#EFECE6] text-xs font-medium text-[#2C221E]">
              <CircleUserRound className="w-4 h-4 text-[#0891B2]" />
              <span className="truncate max-w-[140px]">{session.name}</span>
              <span className="text-[#DFD9CE]">|</span>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign Out"
                className="text-[#6B5B54] hover:text-[#C81E32] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-4 py-1.5 rounded-lg border border-[#DFD9CE] bg-[#EFECE6] text-xs font-semibold text-[#2C221E] hover:bg-[#e5e0d7] transition-colors cursor-pointer"
            >
              Lab Login
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          className="md:hidden p-2 rounded-lg border border-[#DFD9CE] bg-[#EFECE6] text-[#2C221E] hover:bg-[#e5e0d7] cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-sm text-slate-700 hover:bg-slate-50"
          >
            Overview
          </Link>
          <Link
            href="/studio"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-3 py-2 rounded-md text-sm ${
              currentPath === "/studio" ? "bg-slate-100 font-semibold text-slate-900" : "text-slate-700"
            }`}
          >
            Diagnostic Studio
          </Link>
          <Link
            href="/docs"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-3 py-2 rounded-md text-sm ${
              currentPath === "/docs" ? "bg-slate-100 font-semibold text-slate-900" : "text-slate-700"
            }`}
          >
            Documentation
          </Link>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            {session ? (
              <>
                <span className="text-xs font-medium text-slate-700">{session.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void handleSignOut();
                  }}
                  className="text-xs font-semibold text-rose-600 cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth("login");
                }}
                className="w-full py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Lab Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
