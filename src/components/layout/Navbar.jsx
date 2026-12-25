"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileSearch, LayoutDashboard, LogIn, LogOut, UserCircle2, } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
export function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const { data: session, isPending } = authClient.useSession();
    const [signingOut, setSigningOut] = React.useState(false);
    const links = [
        { href: "/", label: "Analyzer", icon: FileSearch },
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    ];
    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            await authClient.signOut();
            router.push("/");
            router.refresh();
        }
        finally {
            setSigningOut(false);
        }
    };
    return (<header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-slate-950 dark:text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white dark:bg-white dark:text-slate-950">
            JD
          </span>
          <span>JDMatch</span>
        </Link>

        <div className="flex items-center gap-3">
          <nav className="flex items-center gap-1">
            {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (<Link key={href} href={href} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors", active
                    ? "bg-slate-100 text-slate-950 dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white")}>
                  <Icon className="h-4 w-4"/>
                  <span className="hidden sm:inline">{label}</span>
                </Link>);
        })}
          </nav>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800"/>

          {isPending ? (<div className="h-8 w-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"/>) : session?.user ? (<div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300 md:inline-flex" title={session.user.email}>
                <UserCircle2 className="h-4 w-4 text-slate-400"/>
                <span className="max-w-[140px] truncate font-medium">
                  {session.user.name || session.user.email}
                </span>
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut} disabled={signingOut} className="gap-1.5">
                <LogOut className="h-3.5 w-3.5"/>
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </div>) : (<div className="flex items-center gap-2">
              <Link href="/auth/sign-in" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white">
                <LogIn className="h-3.5 w-3.5"/>
                <span>Sign in</span>
              </Link>
              <Link href="/auth/sign-up" className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
                Sign up
              </Link>
            </div>)}
        </div>
      </div>
    </header>);
}
