"use client";
import * as React from "react";
import { FileText, FileUp, Link2, UploadCloud, Wand2, X } from "lucide-react";
import { cn } from "@/lib/utils";
const MAX_JD_PDF_BYTES = 5 * 1024 * 1024;
const SAMPLE_JD = `Senior Full-Stack Engineer — Stripe (Remote / US)

About the Role
We are looking for a Senior Full-Stack Engineer to build high-reliability checkout and multi-tenant billing experiences used by millions of businesses worldwide.

Requirements
- 5+ years of production experience with TypeScript, React, and Next.js.
- Strong proficiency in PostgreSQL schema design, query optimization, and zero-downtime migrations.
- Hands-on experience designing federated GraphQL APIs and distributed Redis rate-limiting systems.
- Experience instrumenting OpenTelemetry / Datadog tracing and SLO alerting.
- Deep understanding of payment security and PCI-DSS compliance standards.

Nice to Have
- Experience with Kubernetes progressive rollouts.
- Familiarity with Go or Ruby backend services.`;
export function JdInputTabs({ mode, onModeChange, jdText, onJdTextChange, jdUrl, onJdUrlChange, jdFile, onJdFileChange, disabled, }) {
    const pdfInputRef = React.useRef(null);
    const [isDragging, setIsDragging] = React.useState(false);
    const [pdfError, setPdfError] = React.useState(null);
    const validateAndSelectPdf = (candidate) => {
        setPdfError(null);
        if (!candidate) {
            onJdFileChange(null);
            return;
        }
        if (!candidate.name.toLowerCase().endsWith(".pdf")) {
            setPdfError("Only PDF files are supported for Job Description upload.");
            return;
        }
        if (candidate.size > MAX_JD_PDF_BYTES) {
            setPdfError("Job Description PDF exceeds the 5 MB limit.");
            return;
        }
        onJdFileChange(candidate);
    };
    const formatBytes = (bytes) => {
        if (bytes < 1024)
            return `${bytes} B`;
        if (bytes < 1024 * 1024)
            return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };
    return (<div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-zinc-200/70 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900/80">
          <button type="button" disabled={disabled} onClick={() => onModeChange("text")} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all", mode === "text"
            ? "bg-white text-zinc-950 shadow-[0_1px_3px_rgba(9,9,11,0.08)] dark:bg-zinc-800 dark:text-white"
            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200")}>
            <FileText className="h-3.5 w-3.5"/>
            Paste Text
          </button>
          <button type="button" disabled={disabled} onClick={() => onModeChange("pdf")} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all", mode === "pdf"
            ? "bg-white text-zinc-950 shadow-[0_1px_3px_rgba(9,9,11,0.08)] dark:bg-zinc-800 dark:text-white"
            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200")}>
            <FileUp className="h-3.5 w-3.5"/>
            Upload PDF
          </button>
          <button type="button" disabled={disabled} onClick={() => onModeChange("url")} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all", mode === "url"
            ? "bg-white text-zinc-950 shadow-[0_1px_3px_rgba(9,9,11,0.08)] dark:bg-zinc-800 dark:text-white"
            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200")}>
            <Link2 className="h-3.5 w-3.5"/>
            Job URL
          </button>
        </div>

        {mode === "text" && !jdText && (<button type="button" disabled={disabled} onClick={() => onJdTextChange(SAMPLE_JD)} className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400">
            <Wand2 className="h-3.5 w-3.5"/>
            Fill sample JD
          </button>)}
      </div>

      {mode === "text" ? (<div key="jd-mode-text" className="space-y-1.5">
          <textarea value={jdText} onChange={(e) => onJdTextChange(e.target.value)} disabled={disabled} rows={8} placeholder="Paste the full Job Description here (responsibilities, required skills, nice-to-haves)..." className="w-full resize-none rounded-2xl border border-zinc-200/90 bg-white/90 p-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-2xs transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-100 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/15"/>
          <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
            <span>Minimum 80 characters recommended</span>
            <span>{jdText.length.toLocaleString()} / 16,000 chars</span>
          </div>
        </div>) : mode === "pdf" ? (<div key="jd-mode-pdf" className="space-y-2">
          <input key="jd-pdf-input" ref={pdfInputRef} type="file" accept=".pdf,application/pdf" className="hidden" disabled={disabled} onChange={(e) => {
                validateAndSelectPdf(e.target.files?.[0] ?? null);
                e.currentTarget.value = "";
            }}/>

          {jdFile ? (<div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/70 p-4 shadow-2xs dark:border-emerald-800/60 dark:bg-emerald-950/30">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <FileText className="h-5 w-5"/>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {jdFile.name}
                  </p>
                  <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {formatBytes(jdFile.size)} • Ready to extract JD text
                  </p>
                </div>
              </div>
              <button type="button" disabled={disabled} onClick={() => {
                    onJdFileChange(null);
                    if (pdfInputRef.current)
                        pdfInputRef.current.value = "";
                }} aria-label="Remove job description PDF" className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
                <X className="h-4 w-4"/>
              </button>
            </div>) : (<div role="button" tabIndex={0} onClick={() => !disabled && pdfInputRef.current?.click()} onKeyDown={(e) => {
                    if (!disabled && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        pdfInputRef.current?.click();
                    }
                }} onDragOver={(e) => {
                    e.preventDefault();
                    if (!disabled)
                        setIsDragging(true);
                }} onDragLeave={() => setIsDragging(false)} onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (disabled)
                        return;
                    validateAndSelectPdf(e.dataTransfer.files?.[0] ?? null);
                }} className={cn("group flex min-h-[196px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center transition-all duration-200", isDragging
                    ? "border-indigo-500 bg-indigo-50/70 ring-4 ring-indigo-500/10 dark:border-indigo-400 dark:bg-indigo-950/30"
                    : "border-zinc-300/90 bg-zinc-50/60 hover:border-indigo-400/80 hover:bg-indigo-50/30 dark:border-zinc-700/80 dark:bg-zinc-900/40 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/20", disabled && "cursor-not-allowed opacity-60")}>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-zinc-200/80 bg-white text-zinc-700 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-indigo-200 group-hover:text-indigo-600 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300 dark:group-hover:border-indigo-500/40 dark:group-hover:text-indigo-400">
                <UploadCloud className="h-5 w-5"/>
              </div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Drop a Job Description PDF here, or click to browse
              </p>
              <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                PDF only • Max 5 MB • Up to 10 pages
              </p>
            </div>)}

          {pdfError && (<p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {pdfError}
            </p>)}
        </div>) : (<div key="jd-mode-url" className="space-y-2">
          <input key="jd-url-input" type="url" value={jdUrl} onChange={(e) => onJdUrlChange(e.target.value)} disabled={disabled} placeholder="https://boards.greenhouse.io/company/jobs/123456" className="w-full rounded-xl border border-zinc-200/90 bg-white/90 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 shadow-2xs transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-100 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/15"/>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            HTTPS job postings only. Some gated boards (e.g., LinkedIn or
            Workday) block automated scraping—if so, switch to{" "}
            <button type="button" onClick={() => onModeChange("text")} className="underline hover:text-slate-900 dark:hover:text-slate-200">
              Paste JD Text
            </button>{" "}
            or{" "}
            <button type="button" onClick={() => onModeChange("pdf")} className="underline hover:text-slate-900 dark:hover:text-slate-200">
              Upload JD PDF
            </button>
            .
          </p>
        </div>)}
    </div>);
}
