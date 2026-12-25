const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/;
const LINKEDIN_REGEX = /(?:linkedin\.com\/in\/|linkedin:)/i;
const GITHUB_REGEX = /(?:github\.com\/|github:)/i;
const STANDARD_SECTIONS = [
    { name: "Summary", pattern: /^(?:summary|profile|objective|about)\b/im },
    {
        name: "Experience",
        pattern: /^(?:experience|work experience|employment|professional experience)\b/im,
    },
    {
        name: "Skills",
        pattern: /^(?:skills|technical skills|core competencies|technologies)\b/im,
    },
    { name: "Education", pattern: /^(?:education|academic background)\b/im },
    { name: "Projects", pattern: /^(?:projects|selected projects|key projects)\b/im },
];
export const MIN_CHARS_PER_PAGE_FOR_TEXT_PDF = 120;
export function analyzeAtsHeuristics(rawText, pageCount) {
    const normalized = rawText.replace(/\r\n/g, "\n").trim();
    const safePageCount = Math.max(1, pageCount);
    const words = normalized.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const charsPerPage = Math.round(normalized.length / safePageCount);
    const lines = normalized
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    const bulletLines = lines.filter((line) => /^(?:[-*•▪◦‣–—]|\d+\.)\s+/.test(line));
    const bulletCount = bulletLines.length;
    const avgBulletWords = bulletCount > 0
        ? Math.round(bulletLines.reduce((sum, line) => sum + line.split(/\s+/).filter(Boolean).length, 0) / bulletCount)
        : 0;
    const detectedSections = STANDARD_SECTIONS.filter(({ pattern }) => pattern.test(normalized)).map(({ name }) => name);
    return {
        pageCount: safePageCount,
        wordCount,
        charsPerPage,
        isLikelyScanned: charsPerPage < MIN_CHARS_PER_PAGE_FOR_TEXT_PDF,
        hasEmail: EMAIL_REGEX.test(normalized),
        hasPhone: PHONE_REGEX.test(normalized),
        hasLinkedIn: LINKEDIN_REGEX.test(normalized),
        hasGitHub: GITHUB_REGEX.test(normalized),
        bulletCount,
        avgBulletWords,
        detectedSections,
    };
}
/**
 * Generates deterministic, hallucination-free ATS audit issues from heuristics.
 */
export function generateDeterministicAtsAudit(heuristics) {
    const issues = [];
    if (!heuristics.hasEmail) {
        issues.push({
            severity: "critical",
            category: "contact",
            message: "No email address detected in resume text.",
            fix_suggestion: "Add a plain-text professional email address in the header (avoid embedding contact info inside images or PDF headers/footers).",
        });
    }
    if (!heuristics.hasPhone) {
        issues.push({
            severity: "warning",
            category: "contact",
            message: "No phone number detected.",
            fix_suggestion: "Include a standard formatted phone number in the contact header.",
        });
    }
    if (!heuristics.hasLinkedIn) {
        issues.push({
            severity: "info",
            category: "contact",
            message: "LinkedIn profile URL not detected.",
            fix_suggestion: "Add your linkedin.com/in/handle URL as clickable plain text.",
        });
    }
    if (heuristics.wordCount < 180) {
        issues.push({
            severity: "warning",
            category: "length",
            message: `Resume appears very short (${heuristics.wordCount} words).`,
            fix_suggestion: "Expand experience bullets with measurable outcomes, technologies used, and scope.",
        });
    }
    else if (heuristics.wordCount > 1200) {
        issues.push({
            severity: "warning",
            category: "length",
            message: `Resume is dense (${heuristics.wordCount} words across ${heuristics.pageCount} page(s)).`,
            fix_suggestion: "Tighten older roles to 2–3 high-impact bullets so recruiters and ATS parsers can scan quickly.",
        });
    }
    if (heuristics.bulletCount < 4) {
        issues.push({
            severity: "warning",
            category: "formatting",
            message: "Very few standard bullet points detected.",
            fix_suggestion: "Replace dense narrative paragraphs with concise bullet points using standard '-' or '•' markers.",
        });
    }
    else if (heuristics.avgBulletWords > 32) {
        issues.push({
            severity: "info",
            category: "readability",
            message: `Bullets average ${heuristics.avgBulletWords} words, which may read as walls of text.`,
            fix_suggestion: "Aim for 15–25 words per bullet point leading with strong action verbs and quantified impact.",
        });
    }
    if (!heuristics.detectedSections.includes("Experience")) {
        issues.push({
            severity: "warning",
            category: "formatting",
            message: "Standard 'Experience' section heading not detected.",
            fix_suggestion: "Use conventional headings like 'Experience', 'Skills', and 'Education' so legacy ATS parsers classify sections accurately.",
        });
    }
    if (!heuristics.detectedSections.includes("Skills")) {
        issues.push({
            severity: "info",
            category: "formatting",
            message: "Dedicated 'Skills' section heading not detected.",
            fix_suggestion: "Add a concise 'Skills' section grouping core languages, frameworks, and tools.",
        });
    }
    return issues;
}
/**
 * Computes a deterministic 0-100 baseline ATS readability score from heuristics.
 */
export function computeDeterministicAtsScore(heuristics) {
    let score = 100;
    if (!heuristics.hasEmail)
        score -= 18;
    if (!heuristics.hasPhone)
        score -= 6;
    if (!heuristics.hasLinkedIn)
        score -= 4;
    if (heuristics.wordCount < 180)
        score -= 15;
    if (heuristics.wordCount > 1200)
        score -= 10;
    if (heuristics.bulletCount < 4)
        score -= 12;
    if (heuristics.avgBulletWords > 32)
        score -= 8;
    if (!heuristics.detectedSections.includes("Experience"))
        score -= 10;
    if (!heuristics.detectedSections.includes("Skills"))
        score -= 5;
    if (heuristics.pageCount > 3)
        score -= 8;
    return Math.max(0, Math.min(100, score));
}
