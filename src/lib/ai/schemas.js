import { z } from "zod";
export const skillCategorySchema = z.enum([
    "hard_skill",
    "tool",
    "domain",
    "certification",
]);
export const matchAnalysisOutputSchema = z.object({
    role_title: z
        .string()
        .describe("Inferred job title from the Job Description."),
    company_name: z
        .string()
        .nullable()
        .describe("Inferred company name if present in the JD, otherwise null."),
    seniority_level: z
        .enum(["intern", "junior", "mid", "senior", "staff", "lead", "executive", "unknown"])
        .describe("Target seniority level of the role."),
    executive_summary: z
        .string()
        .describe("2-3 sentence candid assessment of fit and the top 2 concrete actions to improve match rate."),
    scores: z.object({
        hard_skills_score: z.number().int().min(0).max(100),
        experience_alignment_score: z.number().int().min(0).max(100),
        ats_readability_score: z.number().int().min(0).max(100),
        rationale: z.string(),
    }),
    skill_gap_matrix: z.object({
        matched: z.array(z.object({
            skill: z.string(),
            category: skillCategorySchema,
            resume_evidence: z.string(),
        })),
        missing_high_priority: z.array(z.object({
            skill: z.string(),
            category: skillCategorySchema,
            jd_context: z.string(),
        })),
        nice_to_have: z.array(z.object({
            skill: z.string(),
            category: skillCategorySchema,
            jd_context: z.string(),
        })),
    }),
    bullet_rewrites: z.array(z.object({
        role_context: z
            .string()
            .describe("Role and employer, e.g. 'Senior Engineer @ Acme Corp'"),
        original_bullet: z
            .string()
            .describe("Copied verbatim from the untrusted resume."),
        rewritten_bullet: z.string(),
        method_used: z.enum(["STAR", "XYZ"]),
        added_keywords: z.array(z.string()),
        reasoning: z.string(),
        requires_user_metric_verification: z.boolean(),
    })),
    ats_audit: z.array(z.object({
        severity: z.enum(["critical", "warning", "info"]),
        category: z.enum([
            "formatting",
            "contact",
            "length",
            "readability",
            "security",
        ]),
        message: z.string(),
        fix_suggestion: z.string(),
    })),
});
