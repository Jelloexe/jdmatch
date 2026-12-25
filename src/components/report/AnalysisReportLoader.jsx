"use client";
import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { PREVIEW_STORAGE_KEY, } from "@/types/analysis";
import { AnalysisReportDashboard } from "./AnalysisReportDashboard";
export function AnalysisReportLoader({ id }) {
    const [report, setReport] = React.useState(null);
    const [error, setError] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    React.useEffect(() => {
        let cancelled = false;
        async function load() {
            if (id === "preview") {
                await Promise.resolve();
                if (cancelled)
                    return;
                try {
                    const stored = sessionStorage.getItem(PREVIEW_STORAGE_KEY);
                    if (!stored) {
                        setError("No preview analysis found in this browser session. Run a new analysis from the home page.");
                    }
                    else {
                        setReport(JSON.parse(stored));
                    }
                }
                catch {
                    setError("Could not load preview analysis.");
                }
                setLoading(false);
                return;
            }
            try {
                const res = await fetch(`/api/analyze/${encodeURIComponent(id)}`);
                const data = await res.json();
                if (cancelled)
                    return;
                if (!res.ok) {
                    setError(data.error ?? "Match analysis not found.");
                    setLoading(false);
                    return;
                }
                const mapped = {
                    id: data.analysis.id,
                    persisted: true,
                    createdAt: data.analysis.createdAt,
                    roleTitle: data.jobDescription.roleTitle,
                    companyName: data.jobDescription.companyName,
                    seniorityLevel: data.jobDescription.seniorityLevel,
                    resumeFileName: data.resume.fileName,
                    resumeTitle: data.resume.title,
                    resumeVersion: data.resume.versionNumber,
                    versionGroupId: data.resume.versionGroupId,
                    executiveSummary: data.analysis.executiveSummary ?? "",
                    scores: {
                        overallScore: data.analysis.overallScore ?? 0,
                        hardSkillsScore: data.analysis.hardSkillsScore ?? 0,
                        experienceScore: data.analysis.experienceScore ?? 0,
                        atsReadabilityScore: data.analysis.atsReadabilityScore ?? 0,
                        semanticSimilarityScore: data.analysis.semanticSimilarityScore ?? null,
                    },
                    skillGapMatrix: data.analysis.skillGapMatrix ?? {
                        matched: [],
                        missing_high_priority: [],
                        nice_to_have: [],
                    },
                    bulletRewrites: data.analysis.bulletRewrites ?? [],
                    atsAudit: data.analysis.atsAudit ?? [],
                    heuristics: data.resume.atsHeuristics,
                    meta: {
                        modelUsed: data.analysis.modelUsed,
                        promptVersion: data.analysis.promptVersion,
                        latencyMs: data.analysis.latencyMs,
                    },
                };
                setReport(mapped);
                setLoading(false);
            }
            catch {
                if (!cancelled) {
                    setError("Failed to fetch match analysis.");
                    setLoading(false);
                }
            }
        }
        load();
        return () => {
            cancelled = true;
        };
    }, [id]);
    if (loading) {
        return (<div className="mx-auto flex max-w-4xl flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin"/>
        <p className="text-sm">Loading match analysis report...</p>
      </div>);
    }
    if (error || !report) {
        return (<div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
        <AlertCircle className="h-10 w-10 text-rose-500"/>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
            Report Unavailable
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {error ?? "This match analysis could not be found."}
          </p>
        </div>
        <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
          <ArrowLeft className="h-4 w-4"/>
          Back to Analyzer
        </Link>
      </div>);
    }
    return <AnalysisReportDashboard report={report}/>;
}
