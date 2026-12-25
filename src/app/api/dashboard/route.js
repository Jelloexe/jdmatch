import { desc, eq } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { getDb, jobDescriptions, matchAnalyses, resumes } from "@/db";
import { resolveOrCreateDbUser } from "@/lib/auth";
import { isR2Configured } from "@/lib/storage";
export async function GET() {
    await connection();
    if (!process.env.DATABASE_URL) {
        return NextResponse.json({
            configured: false,
            user: null,
            stats: {
                avgMatchScore: 0,
                totalAnalyses: 0,
                totalResumes: 0,
                monthlyCredits: 5,
                planTier: "free",
            },
            analyses: [],
            resumeGroups: [],
        });
    }
    const resolved = await resolveOrCreateDbUser();
    if (!resolved) {
        return NextResponse.json({ error: "Unauthorized. Please sign in to view your dashboard." }, { status: 401 });
    }
    const { user } = resolved;
    const db = getDb();
    const [recentAnalyses, userResumes] = await Promise.all([
        db
            .select({
            id: matchAnalyses.id,
            overallScore: matchAnalyses.overallScore,
            hardSkillsScore: matchAnalyses.hardSkillsScore,
            experienceScore: matchAnalyses.experienceScore,
            atsReadabilityScore: matchAnalyses.atsReadabilityScore,
            status: matchAnalyses.status,
            createdAt: matchAnalyses.createdAt,
            resumeId: resumes.id,
            resumeTitle: resumes.title,
            resumeFileName: resumes.fileName,
            resumeVersion: resumes.versionNumber,
            versionGroupId: resumes.versionGroupId,
            roleTitle: jobDescriptions.roleTitle,
            companyName: jobDescriptions.companyName,
            seniorityLevel: jobDescriptions.seniorityLevel,
        })
            .from(matchAnalyses)
            .innerJoin(resumes, eq(matchAnalyses.resumeId, resumes.id))
            .innerJoin(jobDescriptions, eq(matchAnalyses.jobDescriptionId, jobDescriptions.id))
            .where(eq(matchAnalyses.userId, user.id))
            .orderBy(desc(matchAnalyses.createdAt))
            .limit(50),
        db
            .select({
            id: resumes.id,
            versionGroupId: resumes.versionGroupId,
            versionNumber: resumes.versionNumber,
            title: resumes.title,
            fileName: resumes.fileName,
            fileType: resumes.fileType,
            storageKey: resumes.storageKey,
            createdAt: resumes.createdAt,
        })
            .from(resumes)
            .where(eq(resumes.userId, user.id))
            .orderBy(desc(resumes.versionNumber), desc(resumes.createdAt)),
    ]);
    const completedScores = recentAnalyses
        .map((a) => a.overallScore)
        .filter((s) => typeof s === "number");
    const avgMatchScore = completedScores.length > 0
        ? Math.round(completedScores.reduce((sum, s) => sum + s, 0) /
            completedScores.length)
        : 0;
    // Map best/latest score per resumeId
    const scoreByResumeId = new Map();
    for (const analysis of recentAnalyses) {
        if (typeof analysis.overallScore === "number" &&
            !scoreByResumeId.has(analysis.resumeId)) {
            scoreByResumeId.set(analysis.resumeId, analysis.overallScore);
        }
    }
    // Group resumes by versionGroupId
    const groupMap = new Map();
    const r2Ready = isR2Configured();
    for (const r of userResumes) {
        const existing = groupMap.get(r.versionGroupId);
        const versionEntry = {
            id: r.id,
            versionNumber: r.versionNumber,
            fileName: r.fileName,
            fileType: r.fileType,
            canDownload: r2Ready && !r.storageKey.startsWith("local/"),
            latestScore: scoreByResumeId.get(r.id) ?? null,
            createdAt: r.createdAt.toISOString(),
        };
        if (!existing) {
            groupMap.set(r.versionGroupId, {
                versionGroupId: r.versionGroupId,
                title: r.title,
                latestVersion: r.versionNumber,
                versions: [versionEntry],
            });
        }
        else {
            existing.versions.push(versionEntry);
            if (r.versionNumber > existing.latestVersion) {
                existing.latestVersion = r.versionNumber;
                existing.title = r.title;
            }
        }
    }
    return NextResponse.json({
        configured: true,
        user: {
            fullName: user.fullName,
            email: user.email,
            planTier: user.planTier,
            monthlyCredits: user.monthlyCredits,
        },
        stats: {
            avgMatchScore,
            totalAnalyses: recentAnalyses.length,
            totalResumes: userResumes.length,
            monthlyCredits: user.monthlyCredits,
            planTier: user.planTier,
        },
        analyses: recentAnalyses.map((a) => ({
            ...a,
            createdAt: a.createdAt.toISOString(),
        })),
        resumeGroups: Array.from(groupMap.values()),
    });
}
