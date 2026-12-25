"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BarChart3, Coins, Download, FileStack, FileText, History, Loader2, Plus, Search, Trash2, TrendingUp, } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, } from "@/components/ui/card";
function scoreBadgeVariant(score) {
    if (score === null)
        return "secondary";
    if (score >= 75)
        return "success";
    if (score >= 55)
        return "warning";
    return "destructive";
}
export function DashboardClient() {
    const [data, setData] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    const [actionError, setActionError] = React.useState(null);
    const [busyId, setBusyId] = React.useState(null);
    const [search, setSearch] = React.useState("");
    const fetchDashboardData = React.useCallback(async () => {
        try {
            const res = await fetch("/api/dashboard");
            const json = await res.json();
            if (!res.ok) {
                return { payload: null, err: json.error ?? "Failed to load dashboard." };
            }
            return { payload: json, err: null };
        }
        catch {
            return { payload: null, err: "Network error while loading dashboard." };
        }
    }, []);
    const refreshDashboard = React.useCallback(async () => {
        const { payload, err } = await fetchDashboardData();
        if (err) {
            setError(err);
        }
        else if (payload) {
            setData(payload);
        }
    }, [fetchDashboardData]);
    React.useEffect(() => {
        let cancelled = false;
        fetchDashboardData().then(({ payload, err }) => {
            if (cancelled)
                return;
            if (err) {
                setError(err);
            }
            else if (payload) {
                setData(payload);
            }
            setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [fetchDashboardData]);
    const handleDeleteAnalysis = async (analysisId) => {
        setActionError(null);
        setBusyId(analysisId);
        try {
            const res = await fetch(`/api/analyze/${encodeURIComponent(analysisId)}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                const json = await res.json().catch(() => ({}));
                setActionError(json.error ?? "Failed to delete analysis.");
            }
            else {
                await refreshDashboard();
            }
        }
        catch {
            setActionError("Network error while deleting analysis.");
        }
        finally {
            setBusyId(null);
        }
    };
    const handleDownloadResume = async (resumeId) => {
        setActionError(null);
        setBusyId(resumeId);
        try {
            const res = await fetch(`/api/resumes/${encodeURIComponent(resumeId)}`);
            const json = await res.json();
            if (!res.ok || !json.url) {
                setActionError(json.error ?? "Failed to generate download link.");
            }
            else {
                window.open(json.url, "_blank", "noopener,noreferrer");
            }
        }
        catch {
            setActionError("Network error while downloading resume.");
        }
        finally {
            setBusyId(null);
        }
    };
    const handleDeleteResume = async (resumeId) => {
        setActionError(null);
        setBusyId(resumeId);
        try {
            const res = await fetch(`/api/resumes/${encodeURIComponent(resumeId)}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                const json = await res.json().catch(() => ({}));
                setActionError(json.error ?? "Failed to delete resume.");
            }
            else {
                await refreshDashboard();
            }
        }
        catch {
            setActionError("Network error while deleting resume.");
        }
        finally {
            setBusyId(null);
        }
    };
    if (loading) {
        return (<div className="flex flex-1 items-center justify-center gap-2 py-24 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin"/>
        Loading dashboard...
      </div>);
    }
    if (error || !data) {
        return (<Card>
        <CardHeader>
          <CardTitle className="text-base">Dashboard Unavailable</CardTitle>
          <CardDescription>{error ?? "Unable to load data."}</CardDescription>
        </CardHeader>
      </Card>);
    }
    const filteredAnalyses = data.analyses.filter((item) => {
        const q = search.trim().toLowerCase();
        if (!q)
            return true;
        return (item.roleTitle.toLowerCase().includes(q) ||
            (item.companyName ?? "").toLowerCase().includes(q) ||
            item.resumeFileName.toLowerCase().includes(q));
    });
    return (<div className="space-y-6">
      {actionError && (<div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {actionError}
        </div>)}

      {!data.configured && (<div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold">Local Stateless Mode Active</p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Set <code>DATABASE_URL</code> in <code>.env.local</code> and run{" "}
              <code>npm run db:migrate</code> to persist resume versions and
              analysis history.
            </p>
          </div>
          <Link href="/" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950">
            Run Analysis
            <ArrowRight className="h-3.5 w-3.5"/>
          </Link>
        </div>)}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Average Match Score</span>
              <BarChart3 className="h-4 w-4"/>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
              {data.stats.totalAnalyses > 0
            ? `${data.stats.avgMatchScore}%`
            : "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Analyses</span>
              <History className="h-4 w-4"/>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
              {data.stats.totalAnalyses}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Saved Resume Versions</span>
              <FileStack className="h-4 w-4"/>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
              {data.stats.totalResumes}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Credits Remaining</span>
              <Coins className="h-4 w-4"/>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-2xl font-bold text-slate-950 dark:text-white">
                {data.stats.monthlyCredits}
              </p>
              <Badge variant="secondary" className="uppercase">
                {data.stats.planTier}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Analyses Table */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Recent Match Analyses</CardTitle>
              <CardDescription>
                Click any report to inspect skill gaps and bullet rewrites.
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"/>
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search role or resume..." className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"/>
            </div>
          </CardHeader>
          <CardContent>
            {filteredAnalyses.length === 0 ? (<div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
                <FileText className="h-8 w-8 text-slate-400"/>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    No analyses recorded yet
                  </p>
                  <p className="text-xs text-slate-500">
                    Upload your resume and a Job Description to generate your
                    first match report.
                  </p>
                </div>
                <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
                  Run First Analysis
                  <ArrowRight className="h-3.5 w-3.5"/>
                </Link>
              </div>) : (<div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="pb-2.5 font-medium">Role &amp; Company</th>
                      <th className="pb-2.5 font-medium">Resume</th>
                      <th className="pb-2.5 font-medium">Score</th>
                      <th className="pb-2.5 text-right font-medium">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAnalyses.map((item) => (<tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                        <td className="py-3 pr-3">
                          <p className="font-medium text-slate-950 dark:text-white">
                            {item.roleTitle}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.companyName ?? "Company not specified"} •{" "}
                            {new Date(item.createdAt).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="max-w-[160px] truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                            {item.resumeFileName}
                          </p>
                          <span className="text-[11px] text-slate-400">
                            v{item.resumeVersion}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          <Badge variant={scoreBadgeVariant(item.overallScore)}>
                            {item.overallScore !== null
                    ? `${item.overallScore}%`
                    : "N/A"}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-3">
                            <Link href={`/analyze/${item.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white">
                              View
                              <ArrowUpRight className="h-3.5 w-3.5"/>
                            </Link>
                            <button type="button" onClick={() => handleDeleteAnalysis(item.id)} disabled={busyId === item.id} title="Delete analysis" className="text-slate-400 transition-colors hover:text-rose-600 disabled:opacity-50">
                              <Trash2 className="h-3.5 w-3.5"/>
                            </button>
                          </div>
                        </td>
                      </tr>))}
                  </tbody>
                </table>
              </div>)}
          </CardContent>
        </Card>

        {/* Resume Version Library */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-slate-600 dark:text-slate-400"/>
              Resume Versions
            </CardTitle>
            <CardDescription>
              Track score improvements across iterations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.resumeGroups.length === 0 ? (<p className="text-xs text-slate-500">
                Your uploaded resumes and version chains will appear here once
                persisted.
              </p>) : (data.resumeGroups.map((group) => {
            const newest = group.versions[0];
            const oldest = group.versions[group.versions.length - 1];
            const delta = newest?.latestScore != null &&
                oldest?.latestScore != null &&
                group.versions.length > 1
                ? newest.latestScore - oldest.latestScore
                : null;
            return (<div key={group.versionGroupId} className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                        {group.title}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant="secondary">v{group.latestVersion}</Badge>
                        <Link href={`/?versionGroupId=${encodeURIComponent(group.versionGroupId)}&title=${encodeURIComponent(group.title)}`} title="Upload next version" className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                          <Plus className="h-3 w-3"/>
                          New
                        </Link>
                      </div>
                    </div>
                    {delta !== null && (<p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {delta >= 0 ? `+${delta}%` : `${delta}%`} score change
                        since v{oldest.versionNumber}
                      </p>)}
                    <div className="mt-2.5 space-y-1.5">
                      {group.versions.slice(0, 3).map((v) => (<div key={v.id} className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                          <span className="truncate">
                            v{v.versionNumber} • {v.fileName}
                          </span>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-semibold text-slate-900 dark:text-slate-200">
                              {v.latestScore !== null ? `${v.latestScore}%` : "—"}
                            </span>
                            {v.canDownload && (<button type="button" onClick={() => handleDownloadResume(v.id)} disabled={busyId === v.id} title="Download original file" className="text-slate-400 transition-colors hover:text-slate-900 disabled:opacity-50 dark:hover:text-white">
                                <Download className="h-3.5 w-3.5"/>
                              </button>)}
                            <button type="button" onClick={() => handleDeleteResume(v.id)} disabled={busyId === v.id} title="Delete resume version" className="text-slate-400 transition-colors hover:text-rose-600 disabled:opacity-50">
                              <Trash2 className="h-3.5 w-3.5"/>
                            </button>
                          </div>
                        </div>))}
                    </div>
                  </div>);
        }))}
          </CardContent>
        </Card>
      </div>
    </div>);
}
