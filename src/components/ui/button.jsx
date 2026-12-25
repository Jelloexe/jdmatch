import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950 disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-zinc-800 to-zinc-950 text-white shadow-[0_1px_0_rgba(255,255,255,0.16)_inset,0_2px_10px_-2px_rgba(9,9,11,0.35)] hover:from-zinc-700 hover:to-zinc-900 dark:from-zinc-100 dark:to-zinc-200 dark:text-zinc-950 dark:shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_2px_10px_-2px_rgba(0,0,0,0.5)] dark:hover:from-white dark:hover:to-zinc-100",
        accent:
          "bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-[0_1px_0_rgba(255,255,255,0.25)_inset,0_6px_20px_-4px_rgba(79,70,229,0.5)] hover:from-indigo-400 hover:to-indigo-600",
        outline:
          "border border-zinc-200/90 bg-white/80 text-zinc-800 shadow-[0_1px_2px_rgba(9,9,11,0.04)] hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80 dark:hover:text-white",
        ghost:
          "text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-7 text-sm font-semibold",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export function Button({ className, variant, size, ...props }) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
