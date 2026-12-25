import { desc, eq } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { getDb, resumes } from "@/db";
import { resolveOrCreateDbUser } from "@/lib/auth";
export async function GET() {
    await connection();
    if (!process.env.DATABASE_URL) {
        return NextResponse.json({ configured: false, resumes: [] });
    }
    const resolved = await resolveOrCreateDbUser();
    if (!resolved) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const db = getDb();
    const rows = await db
        .select({
        id: resumes.id,
        title: resumes.title,
        fileName: resumes.fileName,
        fileType: resumes.fileType,
        versionNumber: resumes.versionNumber,
        versionGroupId: resumes.versionGroupId,
        createdAt: resumes.createdAt,
    })
        .from(resumes)
        .where(eq(resumes.userId, resolved.user.id))
        .orderBy(desc(resumes.createdAt))
        .limit(30);
    return NextResponse.json({
        configured: true,
        resumes: rows.map((r) => ({
            ...r,
            createdAt: r.createdAt.toISOString(),
        })),
    });
}
