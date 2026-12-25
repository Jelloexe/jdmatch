import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AuthView } from "@/components/auth/AuthView";
const VALID_PATHS = [
    "sign-in",
    "sign-up",
    "forgot-password",
    "reset-password",
];
export function generateStaticParams() {
    return VALID_PATHS.map((path) => ({ path }));
}
async function AuthPageContent({ params, }) {
    const { path } = await params;
    if (!VALID_PATHS.includes(path)) {
        notFound();
    }
    return <AuthView path={path}/>;
}
export default function AuthPage({ params, }) {
    return (<Suspense fallback={<div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12 text-sm text-slate-500">
          Loading...
        </div>}>
      <AuthPageContent params={params}/>
    </Suspense>);
}
