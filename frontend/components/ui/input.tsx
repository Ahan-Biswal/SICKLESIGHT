import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-none border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 px-3 py-1 text-xs text-slate-900 dark:text-white shadow-xs transition-colors file:border-0 file:bg-transparent file:text-xs file:font-medium placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:border-sky-500 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}

        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
