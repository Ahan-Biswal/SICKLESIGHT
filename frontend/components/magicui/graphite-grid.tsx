"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface GraphiteGridProps {
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Technical Graphite Grid / Hemocytometer Pattern
 * Renders a crisp, technical microscopic grid with optical reticle crosshairs.
 */
export function GraphiteGrid({
  width = 40,
  height = 40,
  className,
}: GraphiteGridProps) {
  const id = useId();

  return (
    <div
      style={{
        WebkitMaskImage: "radial-gradient(ellipse 75% 75% at 50% 50%, #000 50%, transparent 95%)",
        maskImage: "radial-gradient(ellipse 75% 75% at 50% 50%, #000 50%, transparent 95%)",
      }}
      className={cn(
        "pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden select-none",
        className
      )}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full text-slate-300/80 dark:text-slate-700/70"
      >
        <defs>
          <pattern
            id={id}
            width={width}
            height={height}
            patternUnits="userSpaceOnUse"
          >
            {/* Fine Grid Line */}
            <path
              d={`M ${width} 0 L 0 0 0 ${height}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            {/* Small intersection marker */}
            <circle cx="0" cy="0" r="1.5" fill="currentColor" opacity="0.6" />
          </pattern>
        </defs>

        {/* Base Grid */}
        <rect width="100%" height="100%" fill={`url(#${id})`} />

        {/* Major Optical Telemetry Crosshairs */}
        <line
          x1="50%"
          y1="0"
          x2="50%"
          y2="100%"
          stroke="rgb(14, 165, 233)"
          strokeOpacity="0.25"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <line
          x1="0"
          y1="50%"
          x2="100%"
          y2="50%"
          stroke="rgb(14, 165, 233)"
          strokeOpacity="0.25"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
      </svg>
    </div>
  );
}
