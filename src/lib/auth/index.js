import { and, desc, eq } from "drizzle-orm";
import { getDb, resumes, users } from "@/db";

/**
 * Resolves (or creates) the application user row for the authenticated Neon Auth session.
 * Returns `null` when DATABASE_URL is not configured or the request is unauthenticated.
 */
export async function resolveOrCreateDbUser() {
  if (!process.env.DATABASE_URL) return null;

  const { auth } = await import("./server");
  const { data: session } = await auth.getSession();
  const authUser = session?.user;
  if (!authUser) return null;

  const db = getDb();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.externalAuthId, authUser.id))
    .limit(1);

  if (existing[0]) {
    let current = existing[0];
    if (
      current.email !== authUser.email ||
      (authUser.name && current.fullName !== authUser.name)
    ) {
      const [synced] = await db
        .update(users)
        .set({
          email: authUser.email,
          fullName: authUser.name ?? current.fullName,
          updatedAt: new Date(),
        })
        .where(eq(users.id, current.id))
        .returning();
      if (synced) current = synced;
    }
    return { user: current, isGuest: false };
  }

  const [created] = await db
    .insert(users)
    .values({
      externalAuthId: authUser.id,
      email: authUser.email,
      fullName: authUser.name ?? null,
    })
    .onConflictDoUpdate({
      target: users.externalAuthId,
      set: {
        email: authUser.email,
        fullName: authUser.name ?? null,
        updatedAt: new Date(),
      },
    })
    .returning();

  return { user: created, isGuest: false };
}

export async function getNextResumeVersion(userId, versionGroupId) {
  const db = getDb();
  const latest = await db
    .select({ versionNumber: resumes.versionNumber })
    .from(resumes)
    .where(
      and(
        eq(resumes.userId, userId),
        eq(resumes.versionGroupId, versionGroupId)
      )
    )
    .orderBy(desc(resumes.versionNumber))
    .limit(1);

  return (latest[0]?.versionNumber ?? 0) + 1;
}
