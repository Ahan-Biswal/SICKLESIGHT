"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { HeroSection } from "@/components/landing/hero-section";
import { AuthModal } from "@/components/landing/auth-modal";

export default function LandingPage() {
  const router = useRouter();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");

  const handleEnterStudio = () => {
    try {
      const session = localStorage.getItem("clinical_session");
      if (session) {
        router.push("/studio");
      } else {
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
    <div className="w-full h-screen overflow-hidden bg-slate-950 text-white selection:bg-rose-500 selection:text-white">
      {/* Full-Screen 100vh Liquid Glass Hero with Looping Video */}
      <HeroSection
        onEnterStudio={handleEnterStudio}
        onOpenAuth={handleOpenAuth}
      />

      {/* Clinical Auth Popup Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authModalMode}
      />
    </div>
  );
}
