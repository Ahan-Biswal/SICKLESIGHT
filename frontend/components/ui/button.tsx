import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-xs font-bold transition-all duration-100 active:scale-[0.97] active:duration-75 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none shadow-sm";

    const variants = {
      default: "bg-sky-600 text-white hover:bg-sky-500 shadow-sky-600/25",
      destructive: "bg-rose-600 text-white hover:bg-rose-500 shadow-rose-600/25",
      outline: "border border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200",
      secondary: "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700",
      ghost: "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-none",
      link: "text-sky-600 underline-offset-4 hover:underline shadow-none",
    };

    const sizes = {
      default: "h-10 px-5 py-2",
      sm: "h-8 rounded-full px-3.5 text-[11px]",
      lg: "h-11 rounded-full px-8 text-sm",
      icon: "h-9 w-9 rounded-full",
    };



    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
