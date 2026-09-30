"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface DotPatternProps {
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  cx?: number;
  cy?: number;
  cr?: number;
  className?: string;
  [key: string]: any;
}

/**
 * Magic UI Dot Pattern
 * Renders a clean, modern dot matrix grid with soft elliptical radial fade.
 */
export function DotPattern({
  width = 28,
  height = 28,
  x = 0,
  y = 0,
  cx = 1,
  cy = 1,
  cr = 1.5,
  className,
  ...props
}: DotPatternProps) {
  const id = useId();

  return (
    <div
      style={{
        WebkitMaskImage: "radial-gradient(ellipse 75% 75% at 50% 50%, #000 55%, transparent 95%)",
        maskImage: "radial-gradient(ellipse 75% 75% at 50% 50%, #000 55%, transparent 95%)",
      }}
      className={cn(
        "pointer-events-none absolute inset-0 z-0 h-full w-full overflow-hidden select-none",
        className
      )}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full text-slate-400/50 dark:text-slate-600/60"
        {...props}
      >
        <defs>
          <pattern
            id={id}
            width={width}
            height={height}
            patternUnits="userSpaceOnUse"
            patternContentUnits="userSpaceOnUse"
            x={x}
            y={y}
          >
            <circle id="pattern-circle" cx={cx} cy={cy} r={cr} fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${id})`} />
      </svg>
    </div>
  );
}
