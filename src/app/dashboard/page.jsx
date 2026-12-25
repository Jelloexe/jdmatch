import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-7 px-4 py-10 sm:px-6">
      <div className="animate-fade-up flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Sparkles className="h-3 w-3" />
            Workspace Overview
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white">
            Your Resume{" "}
            <span className="font-serif italic font-normal text-indigo-600 dark:text-indigo-400">
              Studio Dashboard
            </span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Manage your profile, track ATS match scores, and compare resume
            iterations.
          </p>
        </div>

        <Link
          href="/"
          className="group inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 text-sm font-medium text-white shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_6px_18px_-4px_rgba(79,70,229,0.5)] transition-all duration-200 hover:from-indigo-400 hover:to-indigo-600 active:scale-[0.985]"
        >
          New Analysis
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      </div>

      <DashboardClient />
    </main>
  );
}
