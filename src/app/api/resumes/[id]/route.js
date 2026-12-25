import { and, eq } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { getDb, resumes } from "@/db";
import { resolveOrCreateDbUser } from "@/lib/auth";
import { deleteResumeObject, getResumePresignedDownloadUrl, isR2Configured, } from "@/lib/storage";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(_request, context) {
    await connection();
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
        return NextResponse.json({ error: "Invalid resume ID format." }, { status: 400 });
    }
    if (!process.env.DATABASE_URL) {
        return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
    }
    const resolved = await resolveOrCreateDbUser();
    if (!resolved) {
        return NextResponse.json({ error: "Please sign in to download this resume." }, { status: 401 });
    }
    const db = getDb();
    const [found] = await db
        .select({
        id: resumes.id,
        fileName: resumes.fileName,
        storageKey: resumes.storageKey,
    })
        .from(resumes)
        .where(and(eq(resumes.id, id), eq(resumes.userId, resolved.user.id)))
        .limit(1);
    if (!found) {
        return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }
    if (!isR2Configured() || found.storageKey.startsWith("local/")) {
        return NextResponse.json({
            error: "Original file download is unavailable because object storage (Cloudflare R2) was not configured when this resume was uploaded.",
        }, { status: 404 });
    }
    const url = await getResumePresignedDownloadUrl(found.storageKey, 300);
    return NextResponse.json({ url, fileName: found.fileName });
}
export async function DELETE(_request, context) {
    await connection();
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
        return NextResponse.json({ error: "Invalid resume ID format." }, { status: 400 });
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
        .delete(resumes)
        .where(and(eq(resumes.id, id), eq(resumes.userId, resolved.user.id)))
        .returning({ id: resumes.id, storageKey: resumes.storageKey });
    if (!deleted) {
        return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }
    if (isR2Configured() && !deleted.storageKey.startsWith("local/")) {
        await deleteResumeObject(deleted.storageKey).catch((err) => {
            console.error("[DELETE /api/resumes/[id]] R2 cleanup failed:", err);
        });
    }
    return NextResponse.json({ deleted: true, id: deleted.id });
}
