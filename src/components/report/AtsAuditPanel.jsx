import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldAlert, } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
export function AtsAuditPanel({ issues, heuristics }) {
    const severityOrder = {
        critical: 0,
        warning: 1,
        info: 2,
    };
    const sorted = [...issues].sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
    return (<div className="space-y-4">
      {heuristics && (<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Length</p>
            <p className="mt-0.5 text-lg font-semibold text-slate-950 dark:text-white">
              {heuristics.wordCount} words
            </p>
            <p className="text-[11px] text-slate-400">
              {heuristics.pageCount} page(s)
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Bullets</p>
            <p className="mt-0.5 text-lg font-semibold text-slate-950 dark:text-white">
              {heuristics.bulletCount}
            </p>
            <p className="text-[11px] text-slate-400">
              ~{heuristics.avgBulletWords} words/bullet
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Contact Signals</p>
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge variant={heuristics.hasEmail ? "success" : "destructive"}>
                Email
              </Badge>
              <Badge variant={heuristics.hasLinkedIn ? "success" : "warning"}>
                LinkedIn
              </Badge>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Detected Sections</p>
            <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
              {heuristics.detectedSections.length > 0
                ? heuristics.detectedSections.join(", ")
                : "None detected"}
            </p>
          </div>
        </div>)}

      {sorted.length === 0 ? (<Card>
          <CardContent className="flex items-center gap-3 py-8 text-sm text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5"/>
            No ATS formatting or readability issues detected.
          </CardContent>
        </Card>) : (<div className="space-y-3">
          {sorted.map((issue, idx) => {
                const Icon = issue.category === "security"
                    ? ShieldAlert
                    : issue.severity === "critical"
                        ? AlertCircle
                        : issue.severity === "warning"
                            ? AlertTriangle
                            : Info;
                const badgeVariant = issue.severity === "critical"
                    ? "destructive"
                    : issue.severity === "warning"
                        ? "warning"
                        : "info";
                return (<Card key={`${issue.category}-${idx}`}>
                <CardContent className="flex items-start gap-3.5 p-4">
                  <Icon className={issue.severity === "critical"
                        ? "mt-0.5 h-5 w-5 shrink-0 text-rose-600"
                        : issue.severity === "warning"
                            ? "mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                            : "mt-0.5 h-5 w-5 shrink-0 text-sky-600"}/>
                  <div className="flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={badgeVariant}>
                        {issue.severity.toUpperCase()}
                      </Badge>
                      <Badge variant="secondary">{issue.category}</Badge>
                    </div>
                    <p className="text-sm font-medium text-slate-950 dark:text-slate-100">
                      {issue.message}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Fix:
                      </span>{" "}
                      {issue.fix_suggestion}
                    </p>
                  </div>
                </CardContent>
              </Card>);
            })}
        </div>)}
    </div>);
}
