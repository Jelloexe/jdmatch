import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
export default function DashboardPage() {
    return (<main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Analysis History &amp; Resume Versions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track match scores across job applications and compare resume
            iterations.
          </p>
        </div>

        <Link href="/" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200">
          New Analysis
          <ArrowRight className="h-4 w-4"/>
        </Link>
      </div>

      <DashboardClient />
    </main>);
}
