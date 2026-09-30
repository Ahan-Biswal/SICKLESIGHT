"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface AvatarItem {
  imageUrl: string;
  profileUrl?: string;
  name?: string;
}

interface AvatarCirclesProps {
  className?: string;
  numPeople?: number;
  avatarUrls: AvatarItem[];
}

export const AvatarCircles = ({
  numPeople,
  avatarUrls,
  className,
}: AvatarCirclesProps) => {
  return (
    <div className={cn("z-10 flex -space-x-3 rtl:space-x-reverse items-center", className)}>
      {avatarUrls.map((url, index) => (
        <a
          key={index}
          href={url.profileUrl || "#"}
          title={url.name || `User ${index + 1}`}
          className="relative inline-block transition-transform hover:scale-110 hover:z-20 focus:outline-hidden"
          onClick={(e) => {
            if (!url.profileUrl) e.preventDefault();
          }}
        >
          <img
            className="h-9 w-9 rounded-none border-2 border-white dark:border-slate-900 object-cover shadow-sm bg-slate-200 dark:bg-slate-800"
            src={url.imageUrl}
            width={36}
            height={36}
            alt={url.name || `Avatar ${index + 1}`}
          />
        </a>
      ))}
      {(numPeople !== undefined && numPeople > 0) && (
        <div className="flex h-9 w-9 items-center justify-center rounded-none border-2 border-white dark:border-slate-900 bg-sky-600 text-center text-xs font-bold text-white shadow-sm hover:scale-110 transition-transform cursor-default">
          +{numPeople}
        </div>
      )}

    </div>
  );
};
