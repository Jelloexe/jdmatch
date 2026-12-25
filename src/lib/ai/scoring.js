import { computeDeterministicAtsScore, generateDeterministicAtsAudit, } from "@/lib/parser/ats-heuristics";
export function clampScore(value) {
    return Math.max(0, Math.min(100, Math.round(value)));
}
export function cosineSimilarity(a, b) {
    if (a.length === 0 || a.length !== b.length)
        return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    if (denom === 0)
        return 0;
    return Math.max(0, Math.min(1, dot / denom));
}
/**
 * Checks whether an LLM-quoted `original_bullet` actually appears in the resume
 * (case-insensitive, punctuation-tolerant token overlap >= 70%).
 */
export function isBulletGroundedInResume(originalBullet, resumeText) {
    const cleanBullet = originalBullet
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    if (cleanBullet.length < 12)
        return false;
    const cleanResume = resumeText
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ");
    if (cleanResume.includes(cleanBullet))
        return true;
    const bulletWords = cleanBullet.split(" ").filter((w) => w.length > 2);
    if (bulletWords.length === 0)
        return false;
    const matchedWords = bulletWords.filter((word) => cleanResume.includes(word));
    return matchedWords.length / bulletWords.length >= 0.7;
}
/**
 * Server-side score aggregation so prompt injection cannot force an arbitrary 100% score.
 * Blends LLM rubric scores with deterministic ATS heuristics and embedding cosine similarity.
 */
export function aggregateAndValidateAnalysis(params) {
    const deterministicAts = computeDeterministicAtsScore(params.heuristics);
    const llmAts = clampScore(params.llmOutput.scores.ats_readability_score);
    // Blend deterministic ATS score (60%) + LLM readability assessment (40%)
    const atsReadabilityScore = clampScore(deterministicAts * 0.6 + llmAts * 0.4);
    const hardSkillsScore = clampScore(params.llmOutput.scores.hard_skills_score);
    const experienceScore = clampScore(params.llmOutput.scores.experience_alignment_score);
    // Base weighted score: 45% Hard Skills, 35% Experience, 20% ATS Readability
    let overall = hardSkillsScore * 0.45 +
        experienceScore * 0.35 +
        atsReadabilityScore * 0.2;
    // If embeddings were computed, nudge overall score gently (10% weight) using scaled cosine similarity
    const semanticSimilarityScore = params.semanticSimilarity ?? 0;
    if (params.semanticSimilarity !== null && params.semanticSimilarity > 0) {
        // Typical resume-JD cosine similarities range ~0.35 (poor) to ~0.85 (strong)
        const normalizedSemantic = clampScore(((params.semanticSimilarity - 0.3) / 0.55) * 100);
        overall = overall * 0.9 + normalizedSemantic * 0.1;
    }
    // Filter out hallucinated bullet rewrites not grounded in the actual resume
    const bulletRewrites = params.llmOutput.bullet_rewrites.filter((item) => isBulletGroundedInResume(item.original_bullet, params.resumeText));
    // Merge deterministic ATS issues + injection warnings + LLM audit issues (deduplicated by message)
    const deterministicAudit = generateDeterministicAtsAudit(params.heuristics);
    const injectionAudit = params.detectedInjectionSnippets.length > 0
        ? [
            {
                severity: "critical",
                category: "security",
                message: "Suspicious prompt-injection pattern detected in submitted text and neutralized.",
                fix_suggestion: "Remove hidden or instruction-like text from your resume; modern ATS systems flag manipulation attempts.",
            },
        ]
        : [];
    const seenMessages = new Set();
    const atsAudit = [];
    for (const issue of [
        ...injectionAudit,
        ...deterministicAudit,
        ...params.llmOutput.ats_audit,
    ]) {
        const key = issue.message.toLowerCase().trim();
        if (!seenMessages.has(key)) {
            seenMessages.add(key);
            atsAudit.push(issue);
        }
    }
    return {
        scores: {
            overallScore: clampScore(overall),
            hardSkillsScore,
            experienceScore,
            atsReadabilityScore,
            semanticSimilarityScore,
        },
        bulletRewrites,
        atsAudit,
    };
}
