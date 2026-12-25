import { cn } from "@/lib/utils";
function barColor(score) {
    if (score >= 75)
        return "bg-emerald-500";
    if (score >= 55)
        return "bg-amber-500";
    return "bg-rose-500";
}
export function SubScoreBars({ hardSkillsScore, experienceScore, atsReadabilityScore, semanticSimilarityScore, }) {
    const rows = [
        { label: "Hard Skills Match", weight: "45%", score: hardSkillsScore },
        { label: "Experience Alignment", weight: "35%", score: experienceScore },
        { label: "ATS Readability", weight: "20%", score: atsReadabilityScore },
    ];
    return (<div className="space-y-3.5">
      {rows.map((row) => (<div key={row.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {row.label}{" "}
              <span className="text-xs font-normal text-slate-400">
                ({row.weight})
              </span>
            </span>
            <span className="font-semibold tabular-nums text-slate-950 dark:text-white">
              {row.score}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className={cn("h-full rounded-full transition-all duration-500", barColor(row.score))} style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }}/>
          </div>
        </div>))}

      {semanticSimilarityScore !== null && semanticSimilarityScore > 0 && (<p className="pt-1 text-xs text-slate-500 dark:text-slate-400">
          Embedding Cosine Similarity:{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {(semanticSimilarityScore * 100).toFixed(1)}%
          </span>
        </p>)}
    </div>);
}
