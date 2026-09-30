"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { VideoText } from "@/components/magicui/video-text";
import { InteractiveHoverButton } from "@/components/magicui/interactive-hover-button";

interface HeroSectionProps {
  onEnterStudio: () => void;
}

export const HeroSection = ({ onEnterStudio }: HeroSectionProps) => {
  return (
    <section className="relative pt-6 pb-6 overflow-hidden text-center flex flex-col items-center justify-center">
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col items-center">
        {/* Video Text Component showcasing SICKLESIGHT in large format */}
        <div className="w-full mb-6">
          <VideoText
            text="SICKLESIGHT"
            videoSrc="/video.mp4"
            fontSize={160}
          />
        </div>

        {/* Hero Subtitle */}
        <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-300 font-medium leading-relaxed mb-10">
          Transforming microscopic blood smear analysis with real-time cell segmentation,
          automated sickling index calculation, and instant clinical diagnostic reporting.
        </p>

        {/* Single Primary Action CTA with curved borders */}
        <div className="flex items-center justify-center">
          <InteractiveHoverButton
            text="Enter Diagnostic Studio"
            onClick={onEnterStudio}
            className="py-3.5 px-8 text-sm font-bold uppercase tracking-wider rounded-full shadow-lg shadow-sky-600/20"
          />
        </div>
      </div>
    </section>
  );
};

