import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { embedMany, generateText, Output } from "ai";
import { buildAnalysisUserPrompt, detectPromptInjection, PROMPT_VERSION, SYSTEM_PROMPT, } from "./prompts";
import { matchAnalysisOutputSchema } from "./schemas";
import { aggregateAndValidateAnalysis, cosineSimilarity, } from "./scoring";
export class AiConfigurationError extends Error {
    constructor(message) {
        super(message);
        this.name = "AiConfigurationError";
    }
}
function resolveAiProvider() {
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const preferredModel = process.env.AI_PRIMARY_MODEL;
    if (geminiKey) {
        const google = createGoogleGenerativeAI({ apiKey: geminiKey });
        const modelName = preferredModel && preferredModel.startsWith("gemini")
            ? preferredModel
            : "gemini-2.5-flash";
        return {
            provider: "google",
            modelName,
            languageModel: google(modelName),
            embeddingModel: google.embedding("gemini-embedding-001"),
            embeddingProviderOptions: {
                google: { outputDimensionality: 1536 },
            },
        };
    }
    if (openaiKey) {
        const openai = createOpenAI({ apiKey: openaiKey });
        const modelName = preferredModel && !preferredModel.startsWith("gemini")
            ? preferredModel
            : "gpt-4o-mini";
        return {
            provider: "openai",
            modelName,
            languageModel: openai(modelName),
            embeddingModel: openai.embedding("text-embedding-3-small"),
            embeddingProviderOptions: undefined,
        };
    }
    throw new AiConfigurationError("No AI provider API key configured. Set GEMINI_API_KEY or OPENAI_API_KEY in .env.local.");
}
/**
 * Runs the hybrid AI evaluation pipeline:
 * 1. Prompt-injection scan
 * 2. Parallel: Vector Embeddings (cosine similarity) + Structured LLM Rubric Evaluation
 * 3. Server-side score aggregation, verbatim bullet grounding check, and deterministic ATS merge
 */
export async function runResumeJdAnalysis(params) {
    const startedAt = Date.now();
    const provider = resolveAiProvider();
    const injectionHits = [
        ...detectPromptInjection(params.resumeText),
        ...detectPromptInjection(params.jdText),
    ];
    const userPrompt = buildAnalysisUserPrompt({
        resumeText: params.resumeText,
        jdText: params.jdText,
        heuristics: params.heuristics,
    });
    // Run structured LLM analysis and embeddings in parallel
    const [llmResult, embeddingResult] = await Promise.all([
        generateText({
            model: provider.languageModel,
            system: SYSTEM_PROMPT,
            prompt: userPrompt,
            output: Output.object({
                schema: matchAnalysisOutputSchema,
            }),
            maxOutputTokens: 2500,
            temperature: 0.2,
        }),
        embedMany({
            model: provider.embeddingModel,
            values: [
                params.resumeText.slice(0, 6000),
                params.jdText.slice(0, 6000),
            ],
            providerOptions: provider.embeddingProviderOptions,
        }).catch(() => null),
    ]);
    const parsedOutput = llmResult.output;
    if (!parsedOutput) {
        throw new Error("LLM did not return a valid structured analysis object.");
    }
    const resumeEmbedding = embeddingResult?.embeddings?.[0] ?? null;
    const jdEmbedding = embeddingResult?.embeddings?.[1] ?? null;
    const semanticSimilarity = resumeEmbedding && jdEmbedding
        ? cosineSimilarity(resumeEmbedding, jdEmbedding)
        : null;
    const aggregated = aggregateAndValidateAnalysis({
        llmOutput: parsedOutput,
        heuristics: params.heuristics,
        resumeText: params.resumeText,
        semanticSimilarity,
        detectedInjectionSnippets: injectionHits,
    });
    const latencyMs = Date.now() - startedAt;
    return {
        roleTitle: parsedOutput.role_title,
        companyName: parsedOutput.company_name,
        seniorityLevel: parsedOutput.seniority_level,
        executiveSummary: parsedOutput.executive_summary,
        scores: aggregated.scores,
        skillGapMatrix: parsedOutput.skill_gap_matrix,
        bulletRewrites: aggregated.bulletRewrites,
        atsAudit: aggregated.atsAudit,
        resumeEmbedding: resumeEmbedding && resumeEmbedding.length === 1536
            ? resumeEmbedding
            : null,
        jdEmbedding: jdEmbedding && jdEmbedding.length === 1536 ? jdEmbedding : null,
        meta: {
            modelUsed: provider.modelName,
            promptVersion: PROMPT_VERSION,
            promptTokens: llmResult.usage?.inputTokens ?? 0,
            completionTokens: llmResult.usage?.outputTokens ?? 0,
            latencyMs,
        },
    };
}
