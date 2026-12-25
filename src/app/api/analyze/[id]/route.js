import { and, eq } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { getDb, jobDescriptions, matchAnalyses, resumes } from "@/db";
import { resolveOrCreateDbUser } from "@/lib/auth";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(_request, context) {
    await connection();
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
        return NextResponse.json({ error: "Invalid analysis ID format." }, { status: 400 });
    }
    if (!process.env.DATABASE_URL) {
        return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
    }
    const resolved = await resolveOrCreateDbUser();
    if (!resolved) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const db = getDb();
    const whereClause = and(eq(matchAnalyses.id, id), eq(matchAnalyses.userId, resolved.user.id));
    const rows = await db
        .select({
        analysis: matchAnalyses,
        resume: {
            id: resumes.id,
            title: resumes.title,
            fileName: resumes.fileName,
            versionNumber: resumes.versionNumber,
            versionGroupId: resumes.versionGroupId,
            atsHeuristics: resumes.atsHeuristics,
        },
        jobDescription: {
            id: jobDescriptions.id,
            roleTitle: jobDescriptions.roleTitle,
            companyName: jobDescriptions.companyName,
            seniorityLevel: jobDescriptions.seniorityLevel,
            sourceType: jobDescriptions.sourceType,
            sourceUrl: jobDescriptions.sourceUrl,
        },
    })
        .from(matchAnalyses)
        .innerJoin(resumes, eq(matchAnalyses.resumeId, resumes.id))
        .innerJoin(jobDescriptions, eq(matchAnalyses.jobDescriptionId, jobDescriptions.id))
        .where(whereClause)
        .limit(1);
    if (!rows[0]) {
        return NextResponse.json({ error: "Match analysis not found." }, { status: 404 });
    }
    return NextResponse.json(rows[0]);
}
export async function DELETE(_request, context) {
    await connection();
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
        return NextResponse.json({ error: "Invalid analysis ID format." }, { status: 400 });
    }
    if (!process.env.DATABASE_URL) {
        return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
    }
    const resolved = await resolveOrCreateDbUser();
    if (!resolved) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const db = getDb();
    const [deleted] = await db
        .delete(matchAnalyses)
        .where(and(eq(matchAnalyses.id, id), eq(matchAnalyses.userId, resolved.user.id)))
        .returning({ id: matchAnalyses.id });
    if (!deleted) {
        return NextResponse.json({ error: "Match analysis not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id: deleted.id });
}
