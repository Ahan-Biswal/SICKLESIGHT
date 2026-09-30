"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeTogglerProps {
  className?: string;
}

export const ThemeToggler = ({ className }: ThemeTogglerProps) => {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem("sc-theme") as "light" | "dark" | null;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initialTheme = stored || (prefersDark ? "dark" : "light");
    setTheme(initialTheme);
    if (initialTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = theme === "light" ? "dark" : "light";

    const updateDOM = () => {
      setTheme(nextTheme);
      localStorage.setItem("sc-theme", nextTheme);
      if (nextTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    };

    // Check if View Transitions API is supported
    if (typeof document !== "undefined" && "startViewTransition" in document) {
      (document as any).startViewTransition(() => {
        updateDOM();
      });
    } else {
      updateDOM();
    }

  };

  if (!mounted) {
    return (
      <div className={cn("w-10 h-10 rounded-full border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70", className)} />
    );
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle clinical theme"
      title={`Switch to ${theme === "light" ? "Dark" : "Light"} mode`}
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 shadow-sm backdrop-blur-md transition-all duration-300 hover:scale-105 hover:border-sky-500 cursor-pointer focus:outline-hidden",
        className
      )}
    >
      <Sun
        className={cn(
          "h-5 w-5 transition-transform duration-500 text-amber-500",
          theme === "dark" ? "rotate-90 scale-0 opacity-0 absolute" : "rotate-0 scale-100 opacity-100"
        )}
      />
      <Moon
        className={cn(
          "h-5 w-5 transition-transform duration-500 text-sky-400",
          theme === "light" ? "-rotate-90 scale-0 opacity-0 absolute" : "rotate-0 scale-100 opacity-100"
        )}
      />
    </button>
  );
};
