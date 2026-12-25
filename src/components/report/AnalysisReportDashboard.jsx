"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Download, FileCheck2, FileText, Layers, ShieldCheck, Sparkles, } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { AtsAuditPanel } from "./AtsAuditPanel";
import { BulletDiffViewer } from "./BulletDiffViewer";
import { RadialScoreGauge } from "./RadialScoreGauge";
import { SkillGapMatrix } from "./SkillGapMatrix";
import { SubScoreBars } from "./SubScoreBars";
export function AnalysisReportDashboard({ report, }) {
    const [activeTab, setActiveTab] = React.useState("skills");
    const handleExportJson = () => {
        const blob = new Blob([JSON.stringify(report, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `jdmatch-${report.roleTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };
    const tabs = [
        {
            id: "skills",
            label: "Skill Gap Matrix",
            count: report.skillGapMatrix.matched.length +
                report.skillGapMatrix.missing_high_priority.length +
                report.skillGapMatrix.nice_to_have.length,
            icon: Layers,
        },
        {
            id: "rewrites",
            label: "Bullet Rewriter",
            count: report.bulletRewrites.length,
            icon: Sparkles,
        },
        {
            id: "audit",
            label: "ATS Formatting Audit",
            count: report.atsAudit.length,
            icon: ShieldCheck,
        },
    ];
    return (<div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-200">
              <ArrowLeft className="h-3.5 w-3.5"/>
              New Analysis
            </Link>
            {report.cached && <Badge variant="secondary">Cached ($0)</Badge>}
            {report.seniorityLevel && report.seniorityLevel !== "unknown" && (<Badge variant="secondary" className="capitalize">
                {report.seniorityLevel}
              </Badge>)}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            {report.roleTitle}
            {report.companyName ? (<span className="font-normal text-slate-500">
                {" "}
                @ {report.companyName}
              </span>) : null}
          </h1>
          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <FileText className="h-3.5 w-3.5"/>
            Resume: {report.resumeFileName}
            {report.resumeVersion ? ` (v${report.resumeVersion})` : ""}
            {report.meta?.modelUsed ? ` • Model: ${report.meta.modelUsed}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportJson}>
            <Download className="h-4 w-4"/>
            Export JSON
          </Button>
          <Link href={report.versionGroupId
            ? `/?versionGroupId=${encodeURIComponent(report.versionGroupId)}${report.resumeTitle ? `&title=${encodeURIComponent(report.resumeTitle)}` : ""}`
            : "/"} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200">
            <FileCheck2 className="h-4 w-4"/>
            Re-upload Improved Resume
          </Link>
        </div>
      </div>

      {/* Score Hero */}
      <Card>
        <CardContent className="grid gap-6 p-6 md:grid-cols-[180px_1fr] md:items-center">
          <RadialScoreGauge score={report.scores.overallScore}/>

          <div className="space-y-4">
            <SubScoreBars hardSkillsScore={report.scores.hardSkillsScore} experienceScore={report.scores.experienceScore} atsReadabilityScore={report.scores.atsReadabilityScore} semanticSimilarityScore={report.scores.semanticSimilarityScore}/>

            <div className="rounded-lg border border-slate-100 bg-slate-50/80 p-3.5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <span className="font-semibold text-slate-950 dark:text-white">
                Executive Summary:{" "}
              </span>
              {report.executiveSummary}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Interactive Tabs */}
      <div className="space-y-4">
        <div role="tablist" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          {tabs.map(({ id, label, count, icon: Icon }) => {
            const active = activeTab === id;
            return (<button key={id} role="tab" type="button" aria-selected={active} onClick={() => setActiveTab(id)} className={cn("inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors", active
                    ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                    : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-950 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white")}>
                <Icon className="h-4 w-4"/>
                {label}
                <span className={cn("rounded-full px-1.5 py-0.5 text-[11px]", active
                    ? "bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900"
                    : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300")}>
                  {count}
                </span>
              </button>);
        })}
        </div>

        {activeTab === "skills" && (<SkillGapMatrix matrix={report.skillGapMatrix}/>)}
        {activeTab === "rewrites" && (<BulletDiffViewer rewrites={report.bulletRewrites}/>)}
        {activeTab === "audit" && (<AtsAuditPanel issues={report.atsAudit} heuristics={report.heuristics}/>)}
      </div>
    </div>);
}
