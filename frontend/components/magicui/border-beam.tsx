"use client";

import React from "react";
import { motion, type MotionStyle, type Transition } from "framer-motion";
import { cn } from "@/lib/utils";

interface BorderBeamProps {
  className?: string;
  size?: number;
  duration?: number;
  delay?: number;
  colorFrom?: string;
  colorTo?: string;
  transition?: Transition;
  style?: React.CSSProperties;
  reverse?: boolean;
  initialOffset?: number;
  borderWidth?: number;
}

export const BorderBeam = ({
  className,
  size = 200,
  duration = 8,
  delay = 0,
  colorFrom = "#00f0ff",
  colorTo = "#38bdf8",
  transition,
  style,
  reverse = false,
  initialOffset = 0,
  borderWidth = 1.5,
}: BorderBeamProps) => {
  return (
    <div
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-solid border-transparent"
      style={
        {
          borderWidth: `${borderWidth}px`,
          WebkitMask:
            "linear-gradient(transparent, transparent) padding-box, linear-gradient(#000, #000) border-box",
          WebkitMaskClip: "padding-box, border-box",
          WebkitMaskComposite: "destination-out",
          maskImage:
            "linear-gradient(transparent, transparent), linear-gradient(#000, #000)",
          maskClip: "padding-box, border-box",
          maskComposite: "intersect",
        } as React.CSSProperties
      }
    >
      <motion.div
        className={cn("absolute aspect-square pointer-events-none", className)}
        style={
          {
            width: size,
            offsetPath: `rect(0 auto auto 0 round ${size}px)`,
            background: `linear-gradient(to left, ${colorFrom}, ${colorTo}, transparent)`,
            ...style,
          } as MotionStyle
        }
        initial={{ offsetDistance: `${initialOffset}%` }}
        animate={{
          offsetDistance: reverse
            ? [`${100 - initialOffset}%`, `${-initialOffset}%`]
            : [`${initialOffset}%`, `${100 + initialOffset}%`],
        }}
        transition={{
          repeat: Infinity,
          ease: "linear",
          duration,
          delay: -delay,
          ...transition,
        }}
      />
    </div>
  );
};

