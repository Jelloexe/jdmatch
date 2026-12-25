import { relations, sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, real, smallint, text, timestamp, uuid, vector, } from "drizzle-orm/pg-core";
// ============================================================================
// 1. USERS
// ============================================================================
export const users = pgTable("users", {
    id: uuid("id").defaultRandom().primaryKey(),
    externalAuthId: text("external_auth_id").notNull().unique(),
    email: text("email").notNull().unique(),
    fullName: text("full_name"),
    planTier: text("plan_tier").notNull().default("free"),
    monthlyCredits: integer("monthly_credits").notNull().default(5),
    creditsResetAt: timestamp("credits_reset_at", { withTimezone: true })
        .notNull()
        .default(sql `NOW() + INTERVAL '30 days'`),
    createdAt: timestamp("created_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
}, (table) => [
    check("users_plan_tier_check", sql `${table.planTier} IN ('free', 'pro')`),
]);
// ============================================================================
// 2. RESUMES (Supports Versioning via versionGroupId + versionNumber)
// ============================================================================
export const resumes = pgTable("resumes", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    versionGroupId: uuid("version_group_id").defaultRandom().notNull(),
    versionNumber: integer("version_number").notNull().default(1),
    title: text("title").notNull(),
    fileName: text("file_name").notNull(),
    fileType: text("file_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    storageKey: text("storage_key").notNull(),
    rawText: text("raw_text").notNull(),
    contentHash: text("content_hash").notNull(),
    parsedSections: jsonb("parsed_sections")
        
        .notNull(),
    atsHeuristics: jsonb("ats_heuristics").notNull(),
    embedding: vector("embedding", { dimensions: 1536 }),
    createdAt: timestamp("created_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
}, (table) => [
    check("resumes_file_type_check", sql `${table.fileType} IN ('pdf', 'docx')`),
    index("idx_resumes_user_group").on(table.userId, table.versionGroupId, table.versionNumber),
    index("idx_resumes_content_hash").on(table.userId, table.contentHash),
    index("idx_resumes_embedding").using("hnsw", table.embedding.op("vector_cosine_ops")),
]);
// ============================================================================
// 3. JOB DESCRIPTIONS
// ============================================================================
export const jobDescriptions = pgTable("job_descriptions", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    sourceType: text("source_type").notNull(),
    sourceUrl: text("source_url"),
    companyName: text("company_name"),
    roleTitle: text("role_title").notNull(),
    seniorityLevel: text("seniority_level"),
    rawText: text("raw_text").notNull(),
    contentHash: text("content_hash").notNull(),
    extractedReqs: jsonb("extracted_reqs")
        
        .notNull(),
    embedding: vector("embedding", { dimensions: 1536 }),
    createdAt: timestamp("created_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
}, (table) => [
    check("jd_source_type_check", sql `${table.sourceType} IN ('raw_text', 'url')`),
    index("idx_jds_user_created").on(table.userId, table.createdAt),
    index("idx_jds_embedding").using("hnsw", table.embedding.op("vector_cosine_ops")),
]);
// ============================================================================
// 4. MATCH ANALYSES
// ============================================================================
export const matchAnalyses = pgTable("match_analyses", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    resumeId: uuid("resume_id")
        .notNull()
        .references(() => resumes.id, { onDelete: "cascade" }),
    jobDescriptionId: uuid("job_description_id")
        .notNull()
        .references(() => jobDescriptions.id, { onDelete: "cascade" }),
    cacheKey: text("cache_key").notNull(),
    status: text("status")
        
        .notNull()
        .default("processing"),
    // Scores (0-100)
    overallScore: smallint("overall_score"),
    hardSkillsScore: smallint("hard_skills_score"),
    experienceScore: smallint("experience_score"),
    atsReadabilityScore: smallint("ats_readability_score"),
    semanticSimilarityScore: real("semantic_similarity_score"),
    // Structured AI Outputs
    skillGapMatrix: jsonb("skill_gap_matrix"),
    bulletRewrites: jsonb("bullet_rewrites"),
    atsAudit: jsonb("ats_audit"),
    executiveSummary: text("executive_summary"),
    // Observability & Cost Tracking
    modelUsed: text("model_used").notNull(),
    promptVersion: text("prompt_version").notNull().default("v1.0"),
    promptTokens: integer("prompt_tokens").default(0),
    completionTokens: integer("completion_tokens").default(0),
    latencyMs: integer("latency_ms").default(0),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
}, (table) => [
    check("analyses_status_check", sql `${table.status} IN ('processing', 'completed', 'failed')`),
    check("analyses_overall_score_check", sql `${table.overallScore} BETWEEN 0 AND 100`),
    check("analyses_hard_skills_score_check", sql `${table.hardSkillsScore} BETWEEN 0 AND 100`),
    check("analyses_experience_score_check", sql `${table.experienceScore} BETWEEN 0 AND 100`),
    check("analyses_ats_readability_score_check", sql `${table.atsReadabilityScore} BETWEEN 0 AND 100`),
    index("idx_analyses_user_created").on(table.userId, table.createdAt),
    index("idx_analyses_resume_id").on(table.resumeId),
    index("idx_analyses_cache_key")
        .on(table.cacheKey)
        .where(sql `${table.status} = 'completed'`),
]);
// ============================================================================
// RELATIONS
// ============================================================================
export const usersRelations = relations(users, ({ many }) => ({
    resumes: many(resumes),
    jobDescriptions: many(jobDescriptions),
    matchAnalyses: many(matchAnalyses),
}));
export const resumesRelations = relations(resumes, ({ one, many }) => ({
    user: one(users, {
        fields: [resumes.userId],
        references: [users.id],
    }),
    matchAnalyses: many(matchAnalyses),
}));
export const jobDescriptionsRelations = relations(jobDescriptions, ({ one, many }) => ({
    user: one(users, {
        fields: [jobDescriptions.userId],
        references: [users.id],
    }),
    matchAnalyses: many(matchAnalyses),
}));
export const matchAnalysesRelations = relations(matchAnalyses, ({ one }) => ({
    user: one(users, {
        fields: [matchAnalyses.userId],
        references: [users.id],
    }),
    resume: one(resumes, {
        fields: [matchAnalyses.resumeId],
        references: [resumes.id],
    }),
    jobDescription: one(jobDescriptions, {
        fields: [matchAnalyses.jobDescriptionId],
        references: [jobDescriptions.id],
    }),
}));
