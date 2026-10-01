"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { HeroSection } from "@/components/landing/hero-section";
import { AuthModal } from "@/components/landing/auth-modal";
import { LandingFooter } from "@/components/landing/landing-footer";
import { DynamicBackground } from "@/components/landing/dynamic-background";

export default function LandingPage() {
  const router = useRouter();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");

  // Clinical auth gatekeeper algorithm
  const handleEnterStudio = () => {
    try {
      const session = localStorage.getItem("clinical_session");
      if (session) {
        // User is signed in -> navigate directly to studio
        router.push("/studio");
      } else {
        // User not signed in -> show login / register popup
        setAuthModalMode("login");
        setIsAuthModalOpen(true);
      }
    } catch (e) {
      setAuthModalMode("login");
      setIsAuthModalOpen(true);
    }
  };

  const handleOpenAuth = (mode: "login" | "register") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-transparent text-slate-900 dark:text-slate-100 selection:bg-sky-500 selection:text-white transition-colors duration-200">
      {/* Theme-Adaptive Background: LiquidWave (Light Mode) & Vortex (Dark Mode) */}
      <DynamicBackground />

      {/* Top Navbar */}



      <LandingNavbar
        onOpenAuth={handleOpenAuth}
        onLaunchStudio={handleEnterStudio}
      />

      {/* Clean Single-View Hero */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8">
        <HeroSection onEnterStudio={handleEnterStudio} />
      </main>


      {/* Sharp Clinical Auth Popup Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authModalMode}
      />

      {/* Sharp Clean Footer */}
      <LandingFooter />
    </div>
  );
}
