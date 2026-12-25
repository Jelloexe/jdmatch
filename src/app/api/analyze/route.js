import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, jobDescriptions, matchAnalyses, resumes, } from "@/db";
import { AiConfigurationError, runResumeJdAnalysis } from "@/lib/ai/analyze";
import { PROMPT_VERSION } from "@/lib/ai/prompts";
import { getNextResumeVersion, refundUserCredit, reserveUserCredit, resolveOrCreateDbUser, } from "@/lib/auth";
import { extractJobDescriptionFromPdfBuffer, extractResumeFromBuffer, normalizeText, ScannedPdfError, sha256, UnsupportedFileError, } from "@/lib/parser/extract";
import { checkAnalyzeRateLimit, extractClientIdentifier, } from "@/lib/rate-limit";
import { JdScrapeError, MAX_JD_CHARS, scrapeJobDescriptionFromUrl, } from "@/lib/scraper/jd-scraper";
import { uploadResumeObject } from "@/lib/storage";
export const maxDuration = 60;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function POST(request) {
    let reservedCreditUserId = null;
    try {
        const hasDatabase = Boolean(process.env.DATABASE_URL);
        const hasR2 = Boolean(process.env.R2_ACCOUNT_ID &&
            process.env.R2_ACCESS_KEY_ID &&
            process.env.R2_SECRET_ACCESS_KEY);
        // 1. Resolve authenticated user (when DB is configured) & enforce rate limit
        const resolvedUser = hasDatabase ? await resolveOrCreateDbUser() : null;
        if (hasDatabase && !resolvedUser) {
            return NextResponse.json({
                error: "Please sign in to run a resume analysis.",
                code: "UNAUTHORIZED",
            }, { status: 401 });
        }
        const rateKey = extractClientIdentifier(request, resolvedUser?.user.id ?? null);
        const rate = await checkAnalyzeRateLimit(rateKey);
        if (!rate.success) {
            const retryAfterSec = Math.max(1, Math.ceil((rate.resetAtMs - Date.now()) / 1000));
            return NextResponse.json({
                error: `Rate limit exceeded. Please wait ${retryAfterSec}s before running another analysis.`,
                code: "RATE_LIMITED",
            }, {
                status: 429,
                headers: { "Retry-After": String(retryAfterSec) },
            });
        }
        const formData = await request.formData();
        const file = formData.get("file");
        const jdFile = formData.get("jdFile");
        const rawResumeId = String(formData.get("resumeId") ?? "").trim();
        const rawJdText = String(formData.get("jdText") ?? "").trim();
        const rawJdUrl = String(formData.get("jdUrl") ?? "").trim();
        const customTitle = String(formData.get("title") ?? "").trim();
        const rawVersionGroupId = String(formData.get("versionGroupId") ?? "").trim();
        const hasUploadedFile = file instanceof File && file.size > 0;
        const hasUploadedJdPdf = jdFile instanceof File && jdFile.size > 0;
        const hasSavedResumeId = UUID_REGEX.test(rawResumeId);
        if (!hasUploadedFile && !hasSavedResumeId) {
            return NextResponse.json({ error: "Please upload a PDF/DOCX resume or select a saved resume." }, { status: 400 });
        }
        if (!rawJdText && !rawJdUrl && !hasUploadedJdPdf) {
            return NextResponse.json({
                error: "Please provide a Job Description via text, PDF upload, or job URL.",
            }, { status: 400 });
        }
        // 2. Resolve resume text & heuristics (either from saved DB resume or newly uploaded file)
        let resumeText = "";
        let resumeHash = "";
        let heuristics;
        let parsedSections = null;
        let fileBuffer = null;
        let fileName = "";
        let fileType = "pdf";
        let existingResumeId = null;
        let existingResumeVersion = 1;
        if (hasSavedResumeId && !hasUploadedFile) {
            if (!hasDatabase || !resolvedUser) {
                return NextResponse.json({ error: "Saved resumes require a configured database." }, { status: 400 });
            }
            const db = getDb();
            const [found] = await db
                .select()
                .from(resumes)
                .where(and(eq(resumes.id, rawResumeId), eq(resumes.userId, resolvedUser.user.id)))
                .limit(1);
            if (!found) {
                return NextResponse.json({ error: "Selected saved resume was not found." }, { status: 404 });
            }
            existingResumeId = found.id;
            existingResumeVersion = found.versionNumber;
            resumeText = found.rawText;
            resumeHash = found.contentHash;
            heuristics = found.atsHeuristics;
            fileName = found.fileName;
            fileType = found.fileType;
        }
        else {
            const uploadedFile = file;
            fileBuffer = Buffer.from(await uploadedFile.arrayBuffer());
            const extracted = await extractResumeFromBuffer(fileBuffer);
            resumeText = extracted.rawText;
            resumeHash = extracted.contentHash;
            heuristics = extracted.heuristics;
            parsedSections = extracted.parsedSections;
            fileName = uploadedFile.name;
            fileType = extracted.fileType;
        }
        // 3. Resolve Job Description (PDF upload, raw text, or SSRF-safe URL scrape)
        let jdText = "";
        let sourceType = "raw_text";
        let sourceUrl = null;
        if (hasUploadedJdPdf) {
            const jdBuffer = Buffer.from(await jdFile.arrayBuffer());
            const extractedJd = await extractJobDescriptionFromPdfBuffer(jdBuffer);
            jdText = extractedJd.rawText;
        }
        else if (rawJdUrl && !rawJdText) {
            sourceType = "url";
            sourceUrl = rawJdUrl;
            const scraped = await scrapeJobDescriptionFromUrl(rawJdUrl);
            jdText = scraped.text;
        }
        else {
            jdText = normalizeText(rawJdText).slice(0, MAX_JD_CHARS);
        }
        if (jdText.length < 80) {
            return NextResponse.json({
                error: "Job Description is too short (minimum 80 characters) for an accurate gap analysis.",
            }, { status: 400 });
        }
        const jdHash = sha256(jdText.toLowerCase());
        const cacheKey = sha256(`${resumeHash}:${jdHash}:${PROMPT_VERSION}`);
        // 4. Cache lookup (returns $0 cached result without consuming credits).
        // Skip cache when explicitly uploading a new resume version so the new file is persisted & re-scored.
        const isExplicitVersionUpload = hasUploadedFile && UUID_REGEX.test(rawVersionGroupId);
        if (hasDatabase && resolvedUser) {
            const db = getDb();
            if (!isExplicitVersionUpload) {
                const cached = await db
                    .select()
                    .from(matchAnalyses)
                    .where(and(eq(matchAnalyses.userId, resolvedUser.user.id), eq(matchAnalyses.cacheKey, cacheKey), eq(matchAnalyses.status, "completed")))
                    .orderBy(desc(matchAnalyses.createdAt))
                    .limit(1);
                if (cached[0]) {
                    return NextResponse.json({
                        id: cached[0].id,
                        cached: true,
                        persisted: true,
                        analysis: cached[0],
                    });
                }
            }
            const reserved = await reserveUserCredit(resolvedUser.user.id);
            if (!reserved) {
                return NextResponse.json({
                    error: "You have used all monthly analysis credits on your current plan.",
                    code: "CREDITS_EXHAUSTED",
                }, { status: 402 });
            }
            reservedCreditUserId = resolvedUser.user.id;
        }
        // 5. Run hybrid AI evaluation engine
        const result = await runResumeJdAnalysis({
            resumeText,
            jdText,
            heuristics,
        });
        // 6. Persist resume, JD, and match analysis under the authenticated user
        if (hasDatabase && resolvedUser) {
            const db = getDb();
            const { user } = resolvedUser;
            let resumeIdToLink = existingResumeId;
            let versionNumber = existingResumeVersion;
            if (!resumeIdToLink && fileBuffer && parsedSections) {
                let storageKey = `local/${resumeHash}.${fileType}`;
                if (hasR2) {
                    const uploaded = await uploadResumeObject({
                        userId: user.id,
                        buffer: fileBuffer,
                        fileType,
                        originalFileName: fileName,
                    });
                    storageKey = uploaded.storageKey;
                }
                const validGroupId = UUID_REGEX.test(rawVersionGroupId)
                    ? rawVersionGroupId
                    : undefined;
                versionNumber = validGroupId
                    ? await getNextResumeVersion(user.id, validGroupId)
                    : 1;
                const [savedResume] = await db
                    .insert(resumes)
                    .values({
                    userId: user.id,
                    ...(validGroupId ? { versionGroupId: validGroupId } : {}),
                    versionNumber,
                    title: customTitle || fileName.replace(/\.(pdf|docx)$/i, ""),
                    fileName,
                    fileType,
                    fileSizeBytes: fileBuffer.byteLength,
                    storageKey,
                    rawText: resumeText,
                    contentHash: resumeHash,
                    parsedSections,
                    atsHeuristics: heuristics,
                    embedding: result.resumeEmbedding,
                })
                    .returning();
                resumeIdToLink = savedResume.id;
            }
            const [savedJd] = await db
                .insert(jobDescriptions)
                .values({
                userId: user.id,
                sourceType,
                sourceUrl,
                companyName: result.companyName,
                roleTitle: result.roleTitle,
                seniorityLevel: result.seniorityLevel,
                rawText: jdText,
                contentHash: jdHash,
                extractedReqs: {
                    mustHaveSkills: [
                        ...result.skillGapMatrix.matched.map((s) => s.skill),
                        ...result.skillGapMatrix.missing_high_priority.map((s) => s.skill),
                    ],
                    niceToHaveSkills: result.skillGapMatrix.nice_to_have.map((s) => s.skill),
                    responsibilities: [],
                },
                embedding: result.jdEmbedding,
            })
                .returning();
            const [savedAnalysis] = await db
                .insert(matchAnalyses)
                .values({
                userId: user.id,
                resumeId: resumeIdToLink,
                jobDescriptionId: savedJd.id,
                cacheKey,
                status: "completed",
                overallScore: result.scores.overallScore,
                hardSkillsScore: result.scores.hardSkillsScore,
                experienceScore: result.scores.experienceScore,
                atsReadabilityScore: result.scores.atsReadabilityScore,
                semanticSimilarityScore: result.scores.semanticSimilarityScore,
                skillGapMatrix: result.skillGapMatrix,
                bulletRewrites: result.bulletRewrites,
                atsAudit: result.atsAudit,
                executiveSummary: result.executiveSummary,
                modelUsed: result.meta.modelUsed,
                promptVersion: result.meta.promptVersion,
                promptTokens: result.meta.promptTokens,
                completionTokens: result.meta.completionTokens,
                latencyMs: result.meta.latencyMs,
            })
                .returning();
            // Credit was already atomically reserved prior to running the LLM
            reservedCreditUserId = null;
            return NextResponse.json({
                id: savedAnalysis.id,
                cached: false,
                persisted: true,
                analysis: savedAnalysis,
                meta: {
                    roleTitle: result.roleTitle,
                    companyName: result.companyName,
                    seniorityLevel: result.seniorityLevel,
                    resumeFileName: fileName,
                    resumeVersion: versionNumber,
                    heuristics,
                },
            }, { status: 201 });
        }
        // Stateless fallback when DATABASE_URL is not yet configured
        return NextResponse.json({
            id: null,
            cached: false,
            persisted: false,
            analysis: {
                overallScore: result.scores.overallScore,
                hardSkillsScore: result.scores.hardSkillsScore,
                experienceScore: result.scores.experienceScore,
                atsReadabilityScore: result.scores.atsReadabilityScore,
                semanticSimilarityScore: result.scores.semanticSimilarityScore,
                skillGapMatrix: result.skillGapMatrix,
                bulletRewrites: result.bulletRewrites,
                atsAudit: result.atsAudit,
                executiveSummary: result.executiveSummary,
                modelUsed: result.meta.modelUsed,
                promptVersion: result.meta.promptVersion,
                promptTokens: result.meta.promptTokens,
                completionTokens: result.meta.completionTokens,
                latencyMs: result.meta.latencyMs,
            },
            meta: {
                roleTitle: result.roleTitle,
                companyName: result.companyName,
                seniorityLevel: result.seniorityLevel,
                resumeFileName: fileName,
                heuristics,
            },
        });
    }
    catch (error) {
        if (reservedCreditUserId) {
            await refundUserCredit(reservedCreditUserId).catch((refundErr) => {
                console.error("[POST /api/analyze] Failed to refund credit:", refundErr);
            });
        }
        if (error instanceof ScannedPdfError) {
            return NextResponse.json({
                error: error.message,
                code: "SCANNED_PDF",
                details: {
                    pageCount: error.pageCount,
                    charsPerPage: error.charsPerPage,
                },
            }, { status: 422 });
        }
        if (error instanceof UnsupportedFileError) {
            return NextResponse.json({ error: error.message, code: "UNSUPPORTED_FILE" }, { status: 400 });
        }
        if (error instanceof JdScrapeError) {
            return NextResponse.json({ error: error.message, code: "JD_SCRAPE_FAILED" }, { status: error.statusCode });
        }
        if (error instanceof AiConfigurationError) {
            return NextResponse.json({ error: error.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
        }
        console.error("[POST /api/analyze] Unexpected error:", error);
        return NextResponse.json({ error: "An unexpected error occurred while analyzing your resume." }, { status: 500 });
    }
}
