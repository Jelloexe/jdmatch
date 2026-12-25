"use client";
import * as React from "react";
import { AlertTriangle, Check, Copy, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
export function BulletDiffViewer({ rewrites }) {
    const [copiedIdx, setCopiedIdx] = React.useState(null);
    const handleCopy = async (text, idx) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx(null), 1800);
        }
        catch {
            // Ignore clipboard failures in restricted contexts
        }
    };
    if (rewrites.length === 0) {
        return (<Card>
        <CardContent className="py-10 text-center text-sm text-slate-500">
          No bullet-point rewrites were generated for this resume.
        </CardContent>
      </Card>);
    }
    return (<div className="space-y-4">
      {rewrites.map((item, idx) => (<Card key={`${item.role_context}-${idx}`} className="overflow-hidden">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 py-3 dark:border-slate-800/80 dark:bg-slate-900/50">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.role_context}
              </span>
              <Badge variant="info">
                <Sparkles className="h-3 w-3"/>
                {item.method_used} Method
              </Badge>
            </div>

            <button type="button" onClick={() => handleCopy(item.rewritten_bullet, idx)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
              {copiedIdx === idx ? (<>
                  <Check className="h-3.5 w-3.5 text-emerald-600"/>
                  Copied
                </>) : (<>
                  <Copy className="h-3.5 w-3.5"/>
                  Copy Rewrite
                </>)}
            </button>
          </CardHeader>

          <CardContent className="p-0">
            <div className="grid divide-y divide-slate-100 dark:divide-slate-800 md:grid-cols-2 md:divide-x md:divide-y-0">
              {/* Original */}
              <div className="space-y-2 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Original Bullet
                </p>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  &ldquo;{item.original_bullet}&rdquo;
                </p>
              </div>

              {/* Rewritten */}
              <div className="space-y-3 bg-emerald-50/25 p-5 dark:bg-emerald-950/10">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Suggested Rewrite
                </p>
                <p className="text-sm font-medium leading-relaxed text-slate-950 dark:text-slate-100">
                  &ldquo;{item.rewritten_bullet}&rdquo;
                </p>

                {item.added_keywords.length > 0 && (<div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-slate-500">
                      Added keywords:
                    </span>
                    {item.added_keywords.map((kw) => (<Badge key={kw} variant="success">
                        +{kw}
                      </Badge>))}
                  </div>)}

                {item.requires_user_metric_verification && (<div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"/>
                    <span>
                      Replace bracketed placeholders (e.g., <code>[X%]</code>,{" "}
                      <code>[N]</code>) with your true metrics before applying.
                    </span>
                  </div>)}

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Why this works:
                  </span>{" "}
                  {item.reasoning}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>))}
    </div>);
}
