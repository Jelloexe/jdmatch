"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Download,
  FileStack,
  FileText,
  History,
  Loader2,
  Mail,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function scoreBadgeVariant(score) {
  if (score === null) return "secondary";
  if (score >= 75) return "success";
  if (score >= 55) return "warning";
  return "destructive";
}

function getInitials(name, email) {
  const source = (name || email || "JD").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function DashboardClient() {
  const { data: session } = authClient.useSession();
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
    } catch {
      return { payload: null, err: "Network error while loading dashboard." };
    }
  }, []);

  const refreshDashboard = React.useCallback(async () => {
    const { payload, err } = await fetchDashboardData();
    if (err) {
      setError(err);
    } else if (payload) {
      setData(payload);
    }
  }, [fetchDashboardData]);

  React.useEffect(() => {
    let cancelled = false;
    fetchDashboardData().then(({ payload, err }) => {
      if (cancelled) return;
      if (err) {
        setError(err);
      } else if (payload) {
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
      } else {
        await refreshDashboard();
      }
    } catch {
      setActionError("Network error while deleting analysis.");
    } finally {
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
      } else {
        window.open(json.url, "_blank", "noopener,noreferrer");
      }
    } catch {
      setActionError("Network error while downloading resume.");
    } finally {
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
      } else {
        await refreshDashboard();
      }
    } catch {
      setActionError("Network error while deleting resume.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-2xl border border-zinc-200/80 bg-white/70 dark:border-zinc-800/80 dark:bg-zinc-900/50" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-zinc-200/80 bg-white/70 dark:border-zinc-800/80 dark:bg-zinc-900/50"
            />
          ))}
        </div>
        <div className="flex items-center justify-center gap-2 py-8 font-mono text-xs text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
          Loading your studio workspace...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="animate-scale-in">
        <CardHeader>
          <CardTitle className="text-base">Dashboard Unavailable</CardTitle>
          <CardDescription>{error ?? "Unable to load data."}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const profileName =
    data.user?.fullName || session?.user?.name || "JDMatch Member";
  const profileEmail = data.user?.email || session?.user?.email || "";
  const memberSince = data.user?.createdAt
    ? new Date(data.user.createdAt).toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      })
    : null;
  const bestScore = data.stats.bestMatchScore;

  const filteredAnalyses = data.analyses.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.roleTitle.toLowerCase().includes(q) ||
      (item.companyName ?? "").toLowerCase().includes(q) ||
      item.resumeFileName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {actionError && (
        <div
          role="alert"
          className="animate-scale-in rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {actionError}
        </div>
      )}

      {!data.configured && (
        <div className="animate-fade-up flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold">Local Stateless Mode Active</p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Set <code>DATABASE_URL</code> in <code>.env.local</code> and run{" "}
              <code>npm run db:migrate</code> to persist resume versions and
              analysis history.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950"
          >
            Run Analysis
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Profile Identity Card */}
      <Card className="animate-fade-up overflow-hidden border-indigo-200/60 bg-gradient-to-br from-white via-white to-indigo-50/40 dark:border-indigo-500/20 dark:from-zinc-900/90 dark:via-zinc-900/80 dark:to-indigo-950/30">
        <div className="flex flex-col justify-between gap-5 p-6 md:flex-row md:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-lg font-semibold text-white shadow-[0_8px_24px_-6px_rgba(79,70,229,0.55)] ring-4 ring-indigo-500/10">
              {getInitials(profileName, profileEmail)}
              <span
                title="Signed in"
                className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-900"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold tracking-tight text-zinc-950 dark:text-white">
                  {profileName}
                </h2>
                <Badge variant="info" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  Studio Member
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                {profileEmail && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <span className="truncate">{profileEmail}</span>
                  </span>
                )}
                {memberSince && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    Member since {memberSince}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-zinc-200/70 bg-white/75 px-4 py-3 backdrop-blur-sm dark:border-zinc-800/80 dark:bg-zinc-950/60">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Personal Best Match
              </p>
              <p className="font-mono text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                {bestScore !== null ? `${bestScore}%` : "No reports yet"}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 4 Aligned KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="animate-fade-up delay-1 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/70 hover:shadow-md dark:hover:border-indigo-500/40">
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Average Match Score</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <BarChart3 className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
              {data.stats.totalAnalyses > 0
                ? `${data.stats.avgMatchScore}%`
                : "—"}
            </p>
          </div>
        </Card>

        <Card className="animate-fade-up delay-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/70 hover:shadow-md dark:hover:border-indigo-500/40">
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Best Match Score</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
                <Trophy className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
              {bestScore !== null ? `${bestScore}%` : "—"}
            </p>
          </div>
        </Card>

        <Card className="animate-fade-up delay-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/70 hover:shadow-md dark:hover:border-indigo-500/40">
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Total Analyses</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <History className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
              {data.stats.totalAnalyses}
            </p>
          </div>
        </Card>

        <Card className="animate-fade-up delay-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/70 hover:shadow-md dark:hover:border-indigo-500/40">
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Saved Resume Versions</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <FileStack className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
              {data.stats.totalResumes}
            </p>
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* Recent Analyses Table */}
        <Card className="animate-fade-up delay-2 lg:col-span-2">
          <CardHeader className="flex flex-col gap-3 space-y-0 border-b border-zinc-100 p-6 dark:border-zinc-800/80 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-base">Recent Match Analyses</CardTitle>
              <CardDescription>
                Click any report to inspect skill gaps and bullet rewrites.
              </CardDescription>
            </div>
            <div className="relative w-full shrink-0 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search role or resume..."
                className="w-full rounded-xl border border-zinc-200/90 bg-white/90 py-1.5 pl-8.5 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-100"
              />
            </div>
          </CardHeader>
          <div className="p-6">
            {filteredAnalyses.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-200 py-12 text-center dark:border-zinc-800">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800/80">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    No analyses recorded yet
                  </p>
                  <p className="text-xs text-zinc-500">
                    Upload your resume and a Job Description to generate your
                    first match report.
                  </p>
                </div>
                <Link
                  href="/"
                  className="group inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition-all hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
                >
                  Run First Analysis
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-100 font-mono text-[11px] uppercase tracking-wider text-zinc-400 dark:border-zinc-800">
                    <tr>
                      <th className="pb-2.5 font-medium">Role &amp; Company</th>
                      <th className="pb-2.5 font-medium">Resume</th>
                      <th className="pb-2.5 font-medium">Score</th>
                      <th className="pb-2.5 text-right font-medium">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {filteredAnalyses.map((item) => (
                      <tr
                        key={item.id}
                        className="group transition-colors hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20"
                      >
                        <td className="py-3.5 pr-3 align-middle">
                          <p className="font-medium text-zinc-950 dark:text-white">
                            {item.roleTitle}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {item.companyName ?? "Company not specified"} •{" "}
                            {new Date(item.createdAt).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="py-3.5 pr-3 align-middle">
                          <p className="max-w-[160px] truncate text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            {item.resumeFileName}
                          </p>
                          <span className="font-mono text-[11px] text-zinc-400">
                            v{item.resumeVersion}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3.5 pr-3 align-middle">
                          <Badge variant={scoreBadgeVariant(item.overallScore)}>
                            {item.overallScore !== null
                              ? `${item.overallScore}%`
                              : "N/A"}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap py-3.5 text-right align-middle">
                          <div className="inline-flex items-center gap-3">
                            <Link
                              href={`/analyze/${item.id}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400"
                            >
                              View
                              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteAnalysis(item.id)}
                              disabled={busyId === item.id}
                              title="Delete analysis"
                              className="text-zinc-400 transition-colors hover:text-rose-600 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Card>

        {/* Resume Version Library */}
        <Card className="animate-fade-up delay-3">
          <CardHeader className="border-b border-zinc-100 p-6 dark:border-zinc-800/80">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Resume Versions
            </CardTitle>
            <CardDescription>
              Track score improvements across iterations.
            </CardDescription>
          </CardHeader>
          <div className="space-y-3 p-6">
            {data.resumeGroups.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Your uploaded resumes and version chains will appear here once
                persisted.
              </p>
            ) : (
              data.resumeGroups.map((group) => {
                const newest = group.versions[0];
                const oldest = group.versions[group.versions.length - 1];
                const delta =
                  newest?.latestScore != null &&
                  oldest?.latestScore != null &&
                  group.versions.length > 1
                    ? newest.latestScore - oldest.latestScore
                    : null;

                return (
                  <div
                    key={group.versionGroupId}
                    className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/70 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-indigo-500/40 dark:hover:bg-zinc-900/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-zinc-950 dark:text-white">
                        {group.title}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant="secondary">
                          v{group.latestVersion}
                        </Badge>
                        <Link
                          href={`/?versionGroupId=${encodeURIComponent(group.versionGroupId)}&title=${encodeURIComponent(group.title)}`}
                          title="Upload next version"
                          className="inline-flex items-center gap-0.5 rounded-lg border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-400"
                        >
                          <Plus className="h-3 w-3" />
                          New
                        </Link>
                      </div>
                    </div>
                    {delta !== null && (
                      <p className="mt-1 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        {delta >= 0 ? `+${delta}%` : `${delta}%`} score change
                        since v{oldest.versionNumber}
                      </p>
                    )}
                    <div className="mt-2.5 space-y-1.5">
                      {group.versions.slice(0, 3).map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400"
                        >
                          <span className="truncate">
                            <span className="font-mono text-[11px] text-zinc-400">
                              v{v.versionNumber}
                            </span>{" "}
                            • {v.fileName}
                          </span>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono font-semibold text-zinc-900 tabular-nums dark:text-zinc-200">
                              {v.latestScore !== null
                                ? `${v.latestScore}%`
                                : "—"}
                            </span>
                            {v.canDownload && (
                              <button
                                type="button"
                                onClick={() => handleDownloadResume(v.id)}
                                disabled={busyId === v.id}
                                title="Download original file"
                                className="text-zinc-400 transition-colors hover:text-zinc-900 disabled:opacity-50 dark:hover:text-white"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteResume(v.id)}
                              disabled={busyId === v.id}
                              title="Delete resume version"
                              className="text-zinc-400 transition-colors hover:text-rose-600 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
