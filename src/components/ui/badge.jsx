import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight tabular-nums transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950",
        secondary:
          "border-zinc-200/80 bg-zinc-100/80 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-200",
        success:
          "border-emerald-200/80 bg-emerald-50/90 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300",
        warning:
          "border-amber-200/80 bg-amber-50/90 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300",
        destructive:
          "border-rose-200/80 bg-rose-50/90 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300",
        info: "border-indigo-200/80 bg-indigo-50/90 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
