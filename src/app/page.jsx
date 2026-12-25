import { Suspense } from "react";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { AnalyzeForm } from "@/components/analyzer/AnalyzeForm";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <section className="animate-fade-up mx-auto mb-12 max-w-3xl space-y-5 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/90 px-3.5 py-1 text-xs font-medium text-zinc-700 shadow-[0_2px_10px_-3px_rgba(79,70,229,0.18)] backdrop-blur-sm dark:border-indigo-500/30 dark:bg-zinc-900/80 dark:text-zinc-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
          </span>
          <span>ATS Gap Analysis &amp; Zero-Fabrication Bullet Studio</span>
        </div>

        <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-6xl sm:leading-[1.06]">
          Tailor your resume to any role,{" "}
          <span className="font-serif italic font-normal text-indigo-600 dark:text-indigo-400">
            with precision.
          </span>
        </h1>

        <p className="mx-auto max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
          Upload your PDF or DOCX resume alongside a job description—text, PDF,
          or link—for a weighted match score, prioritized skill gap matrix, and
          truthful STAR/XYZ rewrites.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/75 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur-sm dark:border-zinc-800/80 dark:bg-zinc-900/60 dark:text-zinc-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            Hybrid LLM + Embedding Scoring
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/75 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur-sm dark:border-zinc-800/80 dark:bg-zinc-900/60 dark:text-zinc-300">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
            Scanned-PDF &amp; Injection Guarded
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/75 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur-sm dark:border-zinc-800/80 dark:bg-zinc-900/60 dark:text-zinc-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Never Fabricates Experience
          </span>
        </div>
      </section>

      <Suspense fallback={null}>
        <AnalyzeForm />
      </Suspense>
    </main>
  );
}
