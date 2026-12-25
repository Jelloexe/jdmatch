import { and, desc, eq, sql } from "drizzle-orm";
import { getDb, resumes, users } from "@/db";
export function getPlanMonthlyCreditAllowance(planTier) {
    return planTier === "pro" ? 100 : 5;
}
async function refreshUserCreditsIfDue(user) {
    if (user.creditsResetAt.getTime() > Date.now()) {
        return user;
    }
    const db = getDb();
    const nextCredits = getPlanMonthlyCreditAllowance(user.planTier);
    const [updated] = await db
        .update(users)
        .set({
        monthlyCredits: nextCredits,
        creditsResetAt: sql `NOW() + INTERVAL '30 days'`,
        updatedAt: new Date(),
    })
        .where(and(eq(users.id, user.id), sql `${users.creditsResetAt} <= NOW()`))
        .returning();
    return updated ?? user;
}
/**
 * Resolves (or creates) the application user row for the authenticated Neon Auth session.
 * Returns `null` when DATABASE_URL is not configured or the request is unauthenticated.
 */
export async function resolveOrCreateDbUser() {
    if (!process.env.DATABASE_URL)
        return null;
    const { auth } = await import("./server");
    const { data: session } = await auth.getSession();
    const authUser = session?.user;
    if (!authUser)
        return null;
    const db = getDb();
    const existing = await db
        .select()
        .from(users)
        .where(eq(users.externalAuthId, authUser.id))
        .limit(1);
    if (existing[0]) {
        let current = existing[0];
        if (current.email !== authUser.email ||
            (authUser.name && current.fullName !== authUser.name)) {
            const [synced] = await db
                .update(users)
                .set({
                email: authUser.email,
                fullName: authUser.name ?? current.fullName,
                updatedAt: new Date(),
            })
                .where(eq(users.id, current.id))
                .returning();
            if (synced)
                current = synced;
        }
        const refreshed = await refreshUserCreditsIfDue(current);
        return { user: refreshed, isGuest: false };
    }
    const [created] = await db
        .insert(users)
        .values({
        externalAuthId: authUser.id,
        email: authUser.email,
        fullName: authUser.name ?? null,
        planTier: "free",
        monthlyCredits: getPlanMonthlyCreditAllowance("free"),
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
/**
 * Atomically reserves 1 credit if `monthlyCredits > 0`.
 * Returns `true` if a credit was reserved, or `false` if exhausted.
 */
export async function reserveUserCredit(userId) {
    if (!process.env.DATABASE_URL)
        return true;
    const db = getDb();
    const updated = await db
        .update(users)
        .set({
        monthlyCredits: sql `${users.monthlyCredits} - 1`,
        updatedAt: new Date(),
    })
        .where(and(eq(users.id, userId), sql `${users.monthlyCredits} > 0`))
        .returning({ id: users.id });
    return updated.length > 0;
}
/**
 * Refunds 1 credit when an analysis fails after a credit was reserved.
 */
export async function refundUserCredit(userId) {
    if (!process.env.DATABASE_URL)
        return;
    const db = getDb();
    await db
        .update(users)
        .set({
        monthlyCredits: sql `${users.monthlyCredits} + 1`,
        updatedAt: new Date(),
    })
        .where(eq(users.id, userId));
}
export async function getNextResumeVersion(userId, versionGroupId) {
    const db = getDb();
    const latest = await db
        .select({ versionNumber: resumes.versionNumber })
        .from(resumes)
        .where(and(eq(resumes.userId, userId), eq(resumes.versionGroupId, versionGroupId)))
        .orderBy(desc(resumes.versionNumber))
        .limit(1);
    return (latest[0]?.versionNumber ?? 0) + 1;
}
