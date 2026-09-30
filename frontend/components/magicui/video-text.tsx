"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface VideoTextProps {
  text: string;
  videoSrc?: string;
  posterSrc?: string;
  className?: string;
  fontSize?: number;
}

export const VideoText = ({
  text,
  videoSrc = "/video.mp4",
  posterSrc,
  className,
  fontSize = 158,
}: VideoTextProps) => {
  const clipId = useId().replace(/:/g, "_");

  return (
    <div className={cn("relative w-full max-w-6xl lg:max-w-7xl mx-auto flex items-center justify-center select-none overflow-hidden py-3", className)}>
      <div className="w-full aspect-[16/3.6] sm:aspect-[16/3.2] relative flex items-center justify-center">
        <svg
          viewBox="0 0 1000 210"
          className="w-full h-full"
        >
          <defs>
            <clipPath id={clipId}>
              <text
                x="50%"
                y="52%"
                dominantBaseline="central"
                textAnchor="middle"
                fontSize={fontSize}
                fontWeight="900"
                fontFamily="system-ui, -apple-system, sans-serif"
                letterSpacing="-0.035em"
                className="uppercase select-none"
              >
                {text}
              </text>
            </clipPath>
          </defs>



          {/* Video clipped through typography */}
          <foreignObject
            x="0"
            y="0"
            width="1000"
            height="240"
            clipPath={`url(#${clipId})`}
          >
            <div className="w-full h-full flex items-center justify-center bg-slate-900">
              <video
                src={videoSrc}
                poster={posterSrc}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover scale-105"
              />
            </div>
          </foreignObject>
        </svg>
      </div>
    </div>
  );
};
