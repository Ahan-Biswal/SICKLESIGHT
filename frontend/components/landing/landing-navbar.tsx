"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Microscope, LogOut, User } from "lucide-react";
import { RippleButton } from "@/components/magicui/ripple-button";
import { AnimatedThemeToggler } from "@/registry/magicui/animated-theme-toggler";
import { InteractiveHoverButton } from "@/components/magicui/interactive-hover-button";

import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface LandingNavbarProps {
  onOpenAuth: (mode: "login" | "register") => void;
  onLaunchStudio: () => void;
}

export const LandingNavbar = ({
  onOpenAuth,
  onLaunchStudio,
}: LandingNavbarProps) => {
  const [session, setSession] = useState<{ name: string; avatar?: string } | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      try {
        if (isSupabaseConfigured) {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.user) {
            const meta = data.session.user.user_metadata || {};
            const userSession = {
              name: meta.full_name || data.session.user.email?.split("@")[0] || "User",
              avatar: meta.avatar_url || "/avatars/scientist.jpg",
            };
            setSession(userSession);
            localStorage.setItem("clinical_session", JSON.stringify(userSession));
            return;
          }
        }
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
    return () => window.removeEventListener("storage", checkSession);
  }, []);

  const handleSignOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem("clinical_session");
    setSession(null);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-300 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo with sharp geometric box */}
        <Link href="/" className="flex items-center space-x-3 group">
          <div className="w-9 h-9 rounded-none bg-sky-600 flex items-center justify-center text-white shadow-xs group-hover:bg-sky-500 transition-colors">
            <Microscope className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-base font-black tracking-tight uppercase text-slate-900 dark:text-white">
                Sickle<span className="text-sky-600 dark:text-sky-400">Sight</span>
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-none bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
                v2.4
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider hidden sm:block">
              Clinical Hematology AI
            </p>
          </div>
        </Link>

        {/* Right Action Cluster with sharp buttons */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {session ? (
            /* Signed in User chip */
            <div className="flex items-center space-x-2 border border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 px-3 py-1 rounded-full text-xs">
              {session.avatar ? (
                <img
                  src={session.avatar}
                  alt={session.name}
                  className="w-5 h-5 rounded-full object-cover border border-sky-500"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-sky-500" />
              )}
              <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[120px]">
                {session.name}
              </span>
              <button
                onClick={handleSignOut}
                title="Sign Out"
                className="text-slate-400 hover:text-rose-500 transition-colors cursor-pointer pl-1"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            /* Unauthenticated state: Sign In & Register Lab */
            <>
              <RippleButton
                onClick={() => onOpenAuth("login")}
                className="rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400 bg-white/60 dark:bg-slate-900/60 uppercase tracking-wider text-xs font-bold px-4 py-1.5"
              >
                Sign In
              </RippleButton>

              <RippleButton
                onClick={() => onOpenAuth("register")}
                className="rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400 bg-white/60 dark:bg-slate-900/60 uppercase tracking-wider text-xs font-bold px-4 py-1.5 hidden sm:inline-flex"
              >
                Register
              </RippleButton>
            </>
          )}

          <AnimatedThemeToggler />

          <InteractiveHoverButton
            text="Launch Studio"
            onClick={onLaunchStudio}
            className="py-2 px-5 text-xs font-bold uppercase tracking-wider rounded-full"
          />

        </div>
      </div>
    </header>
  );
};
