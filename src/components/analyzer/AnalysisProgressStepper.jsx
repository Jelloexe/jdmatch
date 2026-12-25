"use client";
import * as React from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
const STAGES = [
    {
        title: "Extracting Resume & ATS Heuristics",
        detail: "Validating file signature, text density, and section structure",
    },
    {
        title: "Running Semantic & Skill Gap Analysis",
        detail: "Comparing requirements against verified resume evidence",
    },
    {
        title: "Generating STAR / XYZ Bullet Rewrites",
        detail: "Crafting tailored, hallucination-checked improvements",
    },
];
function ActiveStepper() {
    const [stageIndex, setStageIndex] = React.useState(0);
    React.useEffect(() => {
        const t1 = setTimeout(() => setStageIndex(1), 1800);
        const t2 = setTimeout(() => setStageIndex(2), 4500);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, []);
    return (<div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="grid gap-3 md:grid-cols-3">
        {STAGES.map((stage, idx) => {
            const isDone = idx < stageIndex;
            const isCurrent = idx === stageIndex;
            return (<div key={stage.title} className={cn("flex items-start gap-2.5 rounded-lg p-2.5 transition-colors", isCurrent && "bg-white shadow-sm dark:bg-slate-950")}>
              {isDone ? (<CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>) : isCurrent ? (<Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-slate-900 dark:text-slate-100"/>) : (<span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300 dark:border-slate-700"/>)}
              <div>
                <p className={cn("text-xs font-semibold", isDone || isCurrent
                    ? "text-slate-900 dark:text-slate-100"
                    : "text-slate-400 dark:text-slate-500")}>
                  {stage.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {stage.detail}
                </p>
              </div>
            </div>);
        })}
      </div>
    </div>);
}
export function AnalysisProgressStepper({ active }) {
    if (!active)
        return null;
    return <ActiveStepper />;
}
