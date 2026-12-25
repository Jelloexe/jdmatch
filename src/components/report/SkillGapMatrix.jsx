"use client";
import * as React from "react";
import { AlertCircle, CheckCircle2, PlusCircle, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
const CATEGORIES = [
    { value: "all", label: "All" },
    { value: "hard_skill", label: "Hard Skills" },
    { value: "tool", label: "Tools" },
    { value: "domain", label: "Domain" },
    { value: "certification", label: "Certifications" },
];
export function SkillGapMatrix({ matrix }) {
    const [query, setQuery] = React.useState("");
    const [category, setCategory] = React.useState("all");
    const filterItem = (skill, cat) => {
        const matchesCat = category === "all" || cat === category;
        const matchesQuery = !query.trim() ||
            skill.toLowerCase().includes(query.trim().toLowerCase());
        return matchesCat && matchesQuery;
    };
    const matched = matrix.matched.filter((s) => filterItem(s.skill, s.category));
    const missing = matrix.missing_high_priority.filter((s) => filterItem(s.skill, s.category));
    const niceToHave = matrix.nice_to_have.filter((s) => filterItem(s.skill, s.category));
    return (<div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/>
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter skills..." className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"/>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (<button key={c.value} type="button" onClick={() => setCategory(c.value)} className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", category === c.value
                ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700")}>
              {c.label}
            </button>))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Matched */}
        <Card className="border-emerald-200/80 dark:border-emerald-900/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4"/>
                Matched Skills
              </span>
              <Badge variant="success">{matched.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {matched.length === 0 ? (<p className="text-xs text-slate-500">No matching skills in this filter.</p>) : (matched.map((item) => (<div key={item.skill} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800/80 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.skill}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">
                      {item.category.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {item.resume_evidence}
                  </p>
                </div>)))}
          </CardContent>
        </Card>

        {/* Missing High Priority */}
        <Card className="border-rose-200/80 dark:border-rose-900/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                <AlertCircle className="h-4 w-4"/>
                Missing (High Priority)
              </span>
              <Badge variant="destructive">{missing.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {missing.length === 0 ? (<p className="text-xs text-slate-500">
                No high-priority skill gaps in this filter.
              </p>) : (missing.map((item) => (<div key={item.skill} className="rounded-lg border border-rose-100 bg-rose-50/40 p-3 dark:border-rose-950/60 dark:bg-rose-950/20">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.skill}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-rose-500">
                      {item.category.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {item.jd_context}
                  </p>
                </div>)))}
          </CardContent>
        </Card>

        {/* Nice-to-Have */}
        <Card className="border-amber-200/80 dark:border-amber-900/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                <PlusCircle className="h-4 w-4"/>
                Nice-to-Have
              </span>
              <Badge variant="warning">{niceToHave.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {niceToHave.length === 0 ? (<p className="text-xs text-slate-500">
                No nice-to-have skills in this filter.
              </p>) : (niceToHave.map((item) => (<div key={item.skill} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800/80 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.skill}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">
                      {item.category.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {item.jd_context}
                  </p>
                </div>)))}
          </CardContent>
        </Card>
      </div>
    </div>);
}
