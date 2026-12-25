import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AnalysisReportLoader } from "@/components/report/AnalysisReportLoader";
async function ReportParamsBoundary({ params, }) {
    const { id } = await params;
    return <AnalysisReportLoader id={id}/>;
}
export default function AnalyzeReportPage({ params, }) {
    return (<Suspense fallback={<div className="mx-auto flex max-w-4xl flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin"/>
          <p className="text-sm">Loading match analysis report...</p>
        </div>}>
      <ReportParamsBoundary params={params}/>
    </Suspense>);
}
