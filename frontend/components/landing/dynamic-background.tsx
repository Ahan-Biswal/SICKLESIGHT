"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Dynamically import client-only heavy WebGL / canvas background components
const LiquidWave = dynamic(
  () => import("@/components/rareui/LiquidWave").then((mod) => mod.LiquidWave),
  { ssr: false }
);

const Vortex = dynamic(
  () => import("@/components/ui/vortex").then((mod) => mod.Vortex),
  { ssr: false }
);

export function DynamicBackground() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const checkTheme = () => {
      const isDark = document.documentElement.classList.contains("dark");
      setTheme(isDark ? "dark" : "light");
    };

    // Check initial theme
    checkTheme();

    // Observe changes to html class (theme switcher toggling .dark)
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "attributes" && mutation.attributeName === "class") {
          checkTheme();
        }
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  if (!mounted) {
    return (
      <div className="fixed inset-0 pointer-events-none z-0 bg-slate-50 dark:bg-black transition-colors duration-300" />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none transition-opacity duration-700"
    >
      {theme === "light" ? (
        // Light Theme: Smooth, vibrant hematology liquid wave with clinical cyan, indigo, and erythrocyte rose
        <div className="absolute inset-0 w-full h-full bg-slate-50/80">
          <LiquidWave
            color1="#0284c7" // Deep clinical sky blue
            color2="#818cf8" // Soft hematology indigo
            color3="#f43f5e" // Erythrocyte rose
            mouseForce={32}
            cursorSize={140}
            resolution={0.55}
            autoDemo={true}
            autoSpeed={0.45}
            autoIntensity={2.6}
            className="w-full h-full opacity-85"
          />
        </div>
      ) : (
        // Dark Theme: Deep black obsidian canvas with glowing cosmic particle vortex
        <div className="absolute inset-0 w-full h-full bg-black">
          <Vortex
            backgroundColor="black"
            particleCount={450}
            rangeY={850}
            baseHue={215}
            baseSpeed={0.2}
            rangeSpeed={1.4}
            baseRadius={1}
            rangeRadius={2.2}
            className="w-full h-full"
          />
        </div>
      )}
    </div>
  );
}

export default DynamicBackground;
