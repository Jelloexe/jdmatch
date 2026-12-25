"use client";
import * as React from "react";
import { FileText, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = [".pdf", ".docx"];
export function ResumeDropzone({ file, onFileChange, disabled, }) {
    const inputRef = React.useRef(null);
    const [isDragging, setIsDragging] = React.useState(false);
    const [localError, setLocalError] = React.useState(null);
    const validateAndSelect = (candidate) => {
        setLocalError(null);
        if (!candidate) {
            onFileChange(null);
            return;
        }
        const lower = candidate.name.toLowerCase();
        const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
        if (!hasValidExt) {
            setLocalError("Only PDF and DOCX resume files are supported.");
            return;
        }
        if (candidate.size > MAX_SIZE_BYTES) {
            setLocalError("File exceeds the 5 MB limit.");
            return;
        }
        onFileChange(candidate);
    };
    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (disabled)
            return;
        const dropped = e.dataTransfer.files?.[0] ?? null;
        validateAndSelect(dropped);
    };
    const formatBytes = (bytes) => {
        if (bytes < 1024)
            return `${bytes} B`;
        if (bytes < 1024 * 1024)
            return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };
    return (<div className="space-y-2">
      <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" disabled={disabled} onChange={(e) => {
            validateAndSelect(e.target.files?.[0] ?? null);
            e.currentTarget.value = "";
        }}/>

      {file ? (<div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/70 p-4 shadow-2xs transition-all dark:border-emerald-800/60 dark:bg-emerald-950/30">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-300">
              <FileText className="h-5 w-5"/>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {file.name}
              </p>
              <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {formatBytes(file.size)} • Ready for ATS extraction
              </p>
            </div>
          </div>
          <button type="button" disabled={disabled} onClick={() => {
                onFileChange(null);
                if (inputRef.current)
                    inputRef.current.value = "";
            }} aria-label="Remove resume file" className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
            <X className="h-4 w-4"/>
          </button>
        </div>) : (<div role="button" tabIndex={0} onClick={() => !disabled && inputRef.current?.click()} onKeyDown={(e) => {
                if (!disabled && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    inputRef.current?.click();
                }
            }} onDragOver={(e) => {
                e.preventDefault();
                if (!disabled)
                    setIsDragging(true);
            }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} className={cn("group flex min-h-[216px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center transition-all duration-200", isDragging
                ? "border-indigo-500 bg-indigo-50/70 ring-4 ring-indigo-500/10 dark:border-indigo-400 dark:bg-indigo-950/30"
                : "border-zinc-300/90 bg-zinc-50/60 hover:border-indigo-400/80 hover:bg-indigo-50/30 dark:border-zinc-700/80 dark:bg-zinc-900/40 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/20", disabled && "cursor-not-allowed opacity-60")}>
          <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200/80 bg-white text-zinc-700 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-indigo-200 group-hover:text-indigo-600 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300 dark:group-hover:border-indigo-500/40 dark:group-hover:text-indigo-400">
            <UploadCloud className="h-5 w-5"/>
          </div>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Drop your resume here, or click to browse
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            PDF or DOCX • Max 5 MB • Up to 6 pages
          </p>
        </div>)}

      {localError && (<p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {localError}
        </p>)}
    </div>);
}
