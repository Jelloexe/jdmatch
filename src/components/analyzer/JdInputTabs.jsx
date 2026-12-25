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
        <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          <button type="button" disabled={disabled} onClick={() => onModeChange("text")} className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors", mode === "text"
            ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200")}>
            <FileText className="h-3.5 w-3.5"/>
            Paste JD Text
          </button>
          <button type="button" disabled={disabled} onClick={() => onModeChange("pdf")} className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors", mode === "pdf"
            ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200")}>
            <FileUp className="h-3.5 w-3.5"/>
            Upload JD PDF
          </button>
          <button type="button" disabled={disabled} onClick={() => onModeChange("url")} className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors", mode === "url"
            ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200")}>
            <Link2 className="h-3.5 w-3.5"/>
            Job URL
          </button>
        </div>

        {mode === "text" && !jdText && (<button type="button" disabled={disabled} onClick={() => onJdTextChange(SAMPLE_JD)} className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white">
            <Wand2 className="h-3.5 w-3.5"/>
            Fill sample JD
          </button>)}
      </div>

      {mode === "text" ? (<div key="jd-mode-text" className="space-y-1.5">
          <textarea value={jdText} onChange={(e) => onJdTextChange(e.target.value)} disabled={disabled} rows={8} placeholder="Paste the full Job Description here (responsibilities, required skills, nice-to-haves)..." className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-300"/>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Minimum 80 characters recommended</span>
            <span>{jdText.length.toLocaleString()} / 16,000 chars</span>
          </div>
        </div>) : mode === "pdf" ? (<div key="jd-mode-pdf" className="space-y-2">
          <input key="jd-pdf-input" ref={pdfInputRef} type="file" accept=".pdf,application/pdf" className="hidden" disabled={disabled} onChange={(e) => {
                validateAndSelectPdf(e.target.files?.[0] ?? null);
                e.currentTarget.value = "";
            }}/>

          {jdFile ? (<div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                  <FileText className="h-5 w-5"/>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {jdFile.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatBytes(jdFile.size)} • Ready to extract JD text
                  </p>
                </div>
              </div>
              <button type="button" disabled={disabled} onClick={() => {
                    onJdFileChange(null);
                    if (pdfInputRef.current)
                        pdfInputRef.current.value = "";
                }} aria-label="Remove job description PDF" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100">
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
                }} className={cn("flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors", isDragging
                    ? "border-slate-900 bg-slate-100/80 dark:border-slate-100 dark:bg-slate-900"
                    : "border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-slate-600", disabled && "cursor-not-allowed opacity-60")}>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <UploadCloud className="h-5 w-5"/>
              </div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Drop a Job Description PDF here, or click to browse
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                PDF only • Max 5 MB • Up to 10 pages
              </p>
            </div>)}

          {pdfError && (<p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {pdfError}
            </p>)}
        </div>) : (<div key="jd-mode-url" className="space-y-2">
          <input key="jd-url-input" type="url" value={jdUrl} onChange={(e) => onJdUrlChange(e.target.value)} disabled={disabled} placeholder="https://boards.greenhouse.io/company/jobs/123456" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-300"/>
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
