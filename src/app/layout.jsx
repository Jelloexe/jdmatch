import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";
const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});
const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});
export const metadata = {
    title: "JDMatch — AI Resume & Job-Description Matcher",
    description: "Optimize your resume against any job description with ATS gap analysis, skill matrices, and STAR/XYZ bullet rewrites.",
};
export default function RootLayout({ children, }) {
    return (<html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50/50 text-slate-950 dark:bg-slate-950 dark:text-slate-50">
        <Suspense fallback={<header className="h-14 border-b border-slate-200/80 bg-white/85 dark:border-slate-800/80 dark:bg-slate-950/85"/>}>
          <Navbar />
        </Suspense>
        {children}
      </body>
    </html>);
}
