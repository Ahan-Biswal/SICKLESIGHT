"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Microscope, LogOut, User } from "lucide-react";
import { GooeyNav } from "@/components/ui/gooey-nav";
import { AnimatedThemeToggler } from "@/registry/magicui/animated-theme-toggler";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { ProfileModal } from "@/components/profile/profile-modal";

interface LandingNavbarProps {
  onOpenAuth: (mode: "login" | "register") => void;
  onLaunchStudio?: () => void;
}

export const LandingNavbar = ({
  onOpenAuth,
  onLaunchStudio,
}: LandingNavbarProps) => {
  const [session, setSession] = useState<{ name: string; avatar?: string } | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const stored = localStorage.getItem("clinical_session");
        const existing = stored ? JSON.parse(stored) : {};

        if (isSupabaseConfigured) {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.user) {
            const meta = data.session.user.user_metadata || {};
            const userSession = {
              ...existing,
              id: data.session.user.id,
              email: data.session.user.email,
              name: meta.full_name || existing.name || data.session.user.email?.split("@")[0] || "Lab Clinician",
              organization: meta.organization || existing.organization || "SickleSight Lab",
              role: meta.clinical_role || existing.role || "Clinical Specialist",
              avatar: meta.avatar_url || existing.avatar || "/avatars/sickle_avatar_01.png",
            };
            setSession(userSession);
            localStorage.setItem("clinical_session", JSON.stringify(userSession));
            return;
          }
        }
        if (stored && existing.name) {
          setSession(existing);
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
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (session?.user) {
          const meta = session.user.user_metadata || {};
          const stored = localStorage.getItem("clinical_session");
          const existing = stored ? JSON.parse(stored) : {};
          const userSession = {
            ...existing,
            id: session.user.id,
            email: session.user.email,
            name: meta.full_name || existing.name || session.user.email?.split("@")[0] || "Lab Clinician",
            organization: meta.organization || existing.organization || "SickleSight Lab",
            role: meta.clinical_role || existing.role || "Clinical Specialist",
            avatar: meta.avatar_url || existing.avatar || "/avatars/sickle_avatar_01.png",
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

  const navItems = [
    { label: "Overview", href: "/" },
    { label: "Diagnostic Cockpit", href: "/studio" },
    { label: "Documentation", href: "/docs" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#070a12]/80 backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand Monogram & Title */}
        <Link href="/" className="flex items-center space-x-3.5 group shrink-0">
          <div className="w-10 h-10 rounded bg-gradient-to-tr from-sky-600 via-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20 group-hover:scale-105 transition-all">
            <Microscope className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-base font-black tracking-tight text-slate-900 dark:text-white uppercase font-telemetry">
                SICKLE<span className="text-sky-500">SIGHT</span>
              </span>
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-[3px] bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 font-telemetry">
                AI Vision
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-wider uppercase hidden sm:block">
              Hematology Morphology Platform
            </p>
          </div>
        </Link>

        {/* Center: Tactile Fluid-Spring Navigation */}
        <div className="hidden md:flex items-center justify-center flex-1">
          <GooeyNav
            items={navItems}
            size="sm"
            activeColor="#0284c7"
            activeLabelColor="#ffffff"
            className="shadow-sm"
          />
        </div>

        {/* Right: User Auth & Theme Toggler */}
        <div className="flex items-center space-x-3 shrink-0">

          {/* Theme Toggler */}
          <AnimatedThemeToggler />

          {/* User Session or Clinical Lab Sign In */}
          {session ? (
            <div className="flex items-center space-x-1.5 border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/90 p-1 pl-1.5 pr-2 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 shadow-xs">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="flex items-center space-x-2 hover:opacity-85 transition-all cursor-pointer group text-left"
                title="Click to change name and avatar"
              >
                <div className="w-7 h-7 rounded-full overflow-hidden border border-sky-500/60 bg-sky-500/20 text-sky-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  {session.avatar ? (
                    <img
                      src={session.avatar}
                      alt={session.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="truncate max-w-[100px] leading-tight font-bold">{session.name}</span>
                  <span className="text-[9px] text-sky-600 dark:text-sky-400 font-semibold group-hover:underline flex items-center gap-0.5">
                    Edit Profile
                  </span>
                </div>
              </button>
              <div className="w-[1px] h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign Out"
                className="text-slate-400 hover:text-rose-500 transition-colors cursor-pointer p-1"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onOpenAuth("login")}
              className="px-4 py-2 rounded text-xs font-extrabold uppercase tracking-wider text-white bg-slate-900 dark:bg-sky-600 hover:bg-sky-600 dark:hover:bg-sky-500 transition-all shadow-sm cursor-pointer"
            >
              Lab Login
            </button>
          )}
        </div>
      </div>

      {/* Profile & Avatar Settings Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </header>
  );
};
