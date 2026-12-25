import { Suspense } from "react";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { AnalyzeForm } from "@/components/analyzer/AnalyzeForm";
export default function HomePage() {
    return (<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14">
      <section className="mx-auto mb-10 max-w-3xl space-y-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <Sparkles className="h-3.5 w-3.5"/>
          AI-Powered ATS Gap Analysis &amp; Bullet Rewriter
        </span>

        <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
          Tailor Your Resume to Any Job Description in Seconds.
        </h1>

        <p className="text-base text-slate-600 dark:text-slate-400">
          Upload your PDF or DOCX resume and paste a target job description to
          get a weighted match score, prioritized skill gap matrix, and
          zero-fabrication STAR/XYZ bullet rewrites.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600"/>
            Hybrid LLM + Embedding Scoring
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600"/>
            Prompt-Injection &amp; Scanned-PDF Guarded
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600"/>
            Never Fabricates Experience
          </span>
        </div>
      </section>

      <Suspense fallback={null}>
        <AnalyzeForm />
      </Suspense>
    </main>);
}
