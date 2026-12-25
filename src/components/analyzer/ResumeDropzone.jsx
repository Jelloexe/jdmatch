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

      {file ? (<div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
              <FileText className="h-5 w-5"/>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                {file.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatBytes(file.size)} • Ready for ATS extraction
              </p>
            </div>
          </div>
          <button type="button" disabled={disabled} onClick={() => {
                onFileChange(null);
                if (inputRef.current)
                    inputRef.current.value = "";
            }} aria-label="Remove resume file" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100">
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
            }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} className={cn("flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors", isDragging
                ? "border-slate-900 bg-slate-100/80 dark:border-slate-100 dark:bg-slate-900"
                : "border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-slate-600", disabled && "cursor-not-allowed opacity-60")}>
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <UploadCloud className="h-6 w-6"/>
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Drop your resume here, or click to browse
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            PDF or DOCX • Max 5 MB • Up to 6 pages
          </p>
        </div>)}

      {localError && (<p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {localError}
        </p>)}
    </div>);
}
