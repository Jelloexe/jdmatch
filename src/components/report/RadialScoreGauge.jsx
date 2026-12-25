"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
export function RadialScoreGauge({ score, size = 148, }) {
    const clamped = Math.max(0, Math.min(100, Math.round(score)));
    const strokeWidth = 12;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const [animatedOffset, setAnimatedOffset] = React.useState(circumference);
    React.useEffect(() => {
        const target = circumference - (clamped / 100) * circumference;
        const frame = requestAnimationFrame(() => setAnimatedOffset(target));
        return () => cancelAnimationFrame(frame);
    }, [clamped, circumference]);
    const tone = clamped >= 75
        ? {
            stroke: "stroke-emerald-500",
            text: "text-emerald-600 dark:text-emerald-400",
            label: "Strong Fit",
        }
        : clamped >= 55
            ? {
                stroke: "stroke-amber-500",
                text: "text-amber-600 dark:text-amber-400",
                label: "Moderate Fit",
            }
            : {
                stroke: "stroke-rose-500",
                text: "text-rose-600 dark:text-rose-400",
                label: "Needs Tailoring",
            };
    return (<div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} className="stroke-slate-200 dark:stroke-slate-800"/>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={animatedOffset} className={cn("transition-[stroke-dashoffset] duration-700 ease-out", tone.stroke)}/>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            {clamped}%
          </span>
          <span className={cn("text-xs font-semibold", tone.text)}>
            {tone.label}
          </span>
        </div>
      </div>
    </div>);
}
