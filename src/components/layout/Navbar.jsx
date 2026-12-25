"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileSearch,
  LayoutDashboard,
  LogOut,
  Sparkles,
} from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function getInitials(name, email) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [signingOut, setSigningOut] = React.useState(false);

  const links = [
    { href: "/", label: "Studio", icon: FileSearch },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ];

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/75 backdrop-blur-xl dark:border-zinc-800/70 dark:bg-zinc-950/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 font-semibold tracking-tight text-zinc-950 dark:text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-900 via-zinc-800 to-indigo-950 text-xs font-bold text-white shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_4px_12px_-2px_rgba(79,70,229,0.35)] transition-transform duration-200 group-hover:scale-105 dark:from-indigo-500 dark:to-violet-600">
            JD
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-semibold tracking-tight">
              JDMatch
            </span>
            <span className="hidden text-[10px] font-medium tracking-wide text-zinc-400 sm:inline">
              ATS STUDIO
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <nav className="flex items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-100/70 p-1 dark:border-zinc-800/80 dark:bg-zinc-900/70">
            {links.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150",
                    active
                      ? "bg-white text-zinc-950 shadow-[0_1px_3px_rgba(9,9,11,0.08)] dark:bg-zinc-800 dark:text-white"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden h-5 w-px bg-zinc-200/80 dark:bg-zinc-800 sm:block" />

          {isPending ? (
            <div className="h-8 w-24 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800/80" />
          ) : session?.user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="hidden items-center gap-2 rounded-full border border-zinc-200/80 bg-white/80 py-1 pl-1 pr-3 text-xs text-zinc-700 shadow-2xs transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 md:inline-flex"
                title={session.user.email}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600/10 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {getInitials(session.user.name, session.user.email)}
                </span>
                <span className="max-w-[130px] truncate font-medium">
                  {session.user.name || session.user.email}
                </span>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
                className="gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/auth/sign-in"
                className="inline-flex h-8.5 items-center rounded-lg px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/auth/sign-up"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-3.5 text-xs font-medium text-white shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_4px_12px_-2px_rgba(79,70,229,0.45)] transition-all hover:from-indigo-400 hover:to-indigo-600"
              >
                <Sparkles className="h-3 w-3" />
                <span>Get started</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
