"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, FileClock, GitBranch, Loader2, X, } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PREVIEW_STORAGE_KEY, } from "@/types/analysis";
import { AnalysisProgressStepper } from "./AnalysisProgressStepper";
import { JdInputTabs } from "./JdInputTabs";
import { ResumeDropzone } from "./ResumeDropzone";
export function AnalyzeForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const initialVersionGroupId = searchParams.get("versionGroupId") ?? "";
    const initialTitle = searchParams.get("title") ?? "";
    const [file, setFile] = React.useState(null);
    const [versionGroupId, setVersionGroupId] = React.useState(initialVersionGroupId);
    const [resumeTitle, setResumeTitle] = React.useState(initialTitle);
    const [savedResumes, setSavedResumes] = React.useState([]);
    const [selectedResumeId, setSelectedResumeId] = React.useState("");
    const [jdMode, setJdMode] = React.useState("text");
    const [jdText, setJdText] = React.useState("");
    const [jdUrl, setJdUrl] = React.useState("");
    const [jdFile, setJdFile] = React.useState(null);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [errorState, setErrorState] = React.useState(null);
    // Sync versionGroupId / title when navigating from "Re-upload Improved Resume"
    // and clear any previously selected saved resume so the new file is uploaded.
    const paramsKey = `${initialVersionGroupId}::${initialTitle}`;
    const [prevParamsKey, setPrevParamsKey] = React.useState(paramsKey);
    if (paramsKey !== prevParamsKey) {
        setPrevParamsKey(paramsKey);
        setVersionGroupId(initialVersionGroupId);
        setResumeTitle(initialTitle);
        if (initialVersionGroupId) {
            setSelectedResumeId("");
            setFile(null);
            setErrorState(null);
            setIsSubmitting(false);
        }
    }
    React.useEffect(() => {
        let cancelled = false;
        async function loadSavedResumes() {
            try {
                const res = await fetch("/api/resumes");
                if (!res.ok)
                    return;
                const json = await res.json();
                if (!cancelled && Array.isArray(json.resumes)) {
                    setSavedResumes(json.resumes);
                }
            }
            catch {
                // Ignore silently when unauthenticated or offline
            }
        }
        loadSavedResumes();
        return () => {
            cancelled = true;
        };
    }, []);
    const hasResume = Boolean(file) || (!versionGroupId && Boolean(selectedResumeId));
    const hasJd = jdMode === "text"
        ? jdText.trim().length >= 80
        : jdMode === "url"
            ? jdUrl.trim().length > 8
            : Boolean(jdFile);
    const canSubmit = hasResume && hasJd && !isSubmitting;
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!hasResume)
            return;
        setErrorState(null);
        setIsSubmitting(true);
        try {
            const formData = new FormData();
            if (file) {
                formData.append("file", file);
                if (versionGroupId) {
                    formData.append("versionGroupId", versionGroupId);
                }
                if (resumeTitle.trim()) {
                    formData.append("title", resumeTitle.trim());
                }
            }
            else if (selectedResumeId) {
                formData.append("resumeId", selectedResumeId);
            }
            if (jdMode === "text") {
                formData.append("jdText", jdText.trim());
            }
            else if (jdMode === "url") {
                formData.append("jdUrl", jdUrl.trim());
            }
            else if (jdFile) {
                formData.append("jdFile", jdFile);
            }
            const response = await fetch("/api/analyze", {
                method: "POST",
                body: formData,
            });
            const contentType = response.headers.get("content-type") ?? "";
            const payload = contentType.includes("application/json")
                ? await response.json()
                : { error: `Unexpected server response (${response.status}).` };
            if (response.status === 401) {
                setIsSubmitting(false);
                router.push("/auth/sign-in?redirectTo=/");
                return;
            }
            if (!response.ok) {
                setErrorState({
                    message: payload.error ?? "Failed to analyze resume.",
                    code: payload.code,
                });
                setIsSubmitting(false);
                return;
            }
            if (payload.persisted && payload.id) {
                setIsSubmitting(false);
                router.push(`/analyze/${payload.id}`);
                return;
            }
            // Stateless local preview mode (when DATABASE_URL is not configured)
            const previewReport = {
                id: "preview",
                cached: Boolean(payload.cached),
                persisted: false,
                createdAt: new Date().toISOString(),
                roleTitle: payload.meta?.roleTitle ?? "Target Role",
                companyName: payload.meta?.companyName ?? null,
                seniorityLevel: payload.meta?.seniorityLevel ?? null,
                resumeFileName: payload.meta?.resumeFileName ?? file?.name ?? "Saved Resume",
                executiveSummary: payload.analysis.executiveSummary,
                scores: {
                    overallScore: payload.analysis.overallScore,
                    hardSkillsScore: payload.analysis.hardSkillsScore,
                    experienceScore: payload.analysis.experienceScore,
                    atsReadabilityScore: payload.analysis.atsReadabilityScore,
                    semanticSimilarityScore: payload.analysis.semanticSimilarityScore ?? null,
                },
                skillGapMatrix: payload.analysis.skillGapMatrix,
                bulletRewrites: payload.analysis.bulletRewrites ?? [],
                atsAudit: payload.analysis.atsAudit ?? [],
                heuristics: payload.meta?.heuristics,
                meta: {
                    modelUsed: payload.analysis.modelUsed,
                    promptVersion: payload.analysis.promptVersion,
                    latencyMs: payload.analysis.latencyMs,
                },
            };
            sessionStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(previewReport));
            router.push("/analyze/preview");
        }
        catch {
            setErrorState({
                message: "Network error while contacting /api/analyze. Please retry.",
            });
            setIsSubmitting(false);
        }
    };
    return (<form onSubmit={handleSubmit} className="animate-fade-up delay-1 space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600/10 font-mono text-xs font-bold text-indigo-700 ring-1 ring-indigo-600/20 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/25">
                  01
                </span>
                <span>Upload Your Resume</span>
              </span>
              <span className="font-mono text-[11px] font-normal text-zinc-400">
                PDF / DOCX
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {versionGroupId && (<div className="flex items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
                <span className="flex items-center gap-1.5 font-medium">
                  <GitBranch className="h-3.5 w-3.5 shrink-0"/>
                  Uploading as next version of{" "}
                  <strong>{resumeTitle || "your saved resume"}</strong>
                </span>
                <button type="button" onClick={() => {
                setVersionGroupId("");
                setResumeTitle("");
            }} title="Start a new resume instead" className="rounded p-0.5 hover:bg-indigo-100 dark:hover:bg-indigo-900/50">
                  <X className="h-3.5 w-3.5"/>
                </button>
              </div>)}

            <ResumeDropzone file={file} onFileChange={(nextFile) => {
            setFile(nextFile);
            if (nextFile)
                setSelectedResumeId("");
        }} disabled={isSubmitting}/>

            {file && (<div className="space-y-1">
                <label htmlFor="resume-title-input" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Resume Label (optional)
                </label>
                <input id="resume-title-input" type="text" value={resumeTitle} onChange={(e) => setResumeTitle(e.target.value)} disabled={isSubmitting} placeholder="e.g. Staff Backend Resume" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"/>
              </div>)}

            {!versionGroupId && savedResumes.length > 0 && (<div className="space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                <label htmlFor="saved-resume-select" className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <FileClock className="h-3.5 w-3.5"/>
                  Or reuse a previously compared resume
                </label>
                <select id="saved-resume-select" value={selectedResumeId} disabled={isSubmitting} onChange={(e) => {
                const val = e.target.value;
                setSelectedResumeId(val);
                if (val)
                    setFile(null);
            }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
                  <option value="">— Select a saved resume —</option>
                  {savedResumes.map((r) => (<option key={r.id} value={r.id}>
                      {r.title} (v{r.versionNumber}) — {r.fileName}
                    </option>))}
                </select>
              </div>)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600/10 font-mono text-xs font-bold text-indigo-700 ring-1 ring-indigo-600/20 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/25">
                  02
                </span>
                <span>Target Job Description</span>
              </span>
              <span className="font-mono text-[11px] font-normal text-zinc-400">
                TEXT / PDF / URL
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <JdInputTabs mode={jdMode} onModeChange={setJdMode} jdText={jdText} onJdTextChange={setJdText} jdUrl={jdUrl} onJdUrlChange={setJdUrl} jdFile={jdFile} onJdFileChange={setJdFile} disabled={isSubmitting}/>
          </CardContent>
        </Card>
      </div>

      {errorState && (<div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"/>
          <div className="space-y-1">
            <p className="font-semibold">
              {errorState.code === "SCANNED_PDF"
                ? "Scanned Image PDF Detected"
                : errorState.code === "JD_SCRAPE_FAILED"
                    ? "Could Not Scrape Job URL"
                    : errorState.code === "AI_NOT_CONFIGURED"
                        ? "AI Provider Key Required"
                        : "Analysis Failed"}
            </p>
            <p className="text-rose-800 dark:text-rose-300">
              {errorState.message}
            </p>
            {errorState.code === "JD_SCRAPE_FAILED" && (<button type="button" onClick={() => {
                    setJdMode("text");
                    setErrorState(null);
                }} className="text-xs font-semibold underline">
                Switch to Paste JD Text
              </button>)}
          </div>
        </div>)}

      <AnalysisProgressStepper active={isSubmitting}/>

      <div className="flex items-center justify-center pt-1">
        <Button type="submit" variant="accent" size="lg" disabled={!canSubmit} className="group w-full sm:w-auto sm:min-w-[240px]">
          {isSubmitting ? (<>
              <Loader2 className="h-4 w-4 animate-spin"/>
              Analyzing Match...
            </>) : (<>
              Analyze Match
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"/>
            </>)}
        </Button>
      </div>
    </form>);
}
