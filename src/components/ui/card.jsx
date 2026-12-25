import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-zinc-200/80 bg-white/90 text-zinc-950 shadow-[0_1px_2px_rgba(9,9,11,0.03),0_12px_32px_-16px_rgba(9,9,11,0.09)] backdrop-blur-md transition-colors duration-200 dark:border-zinc-800/80 dark:bg-zinc-900/70 dark:text-zinc-50 dark:shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_16px_36px_-18px_rgba(0,0,0,0.6)]",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return (
    <div className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
  );
}

export function CardTitle({ className, ...props }) {
  return (
    <h3
      className={cn("font-semibold leading-none tracking-tight", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }) {
  return (
    <p
      className={cn("text-sm leading-relaxed text-zinc-500 dark:text-zinc-400", className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }) {
  return <div className={cn("p-6 pt-0", className)} {...props} />;
}
