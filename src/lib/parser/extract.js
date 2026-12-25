import crypto from "crypto";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { detectResumeFileType, MAX_RESUME_FILE_BYTES, } from "@/lib/storage";
import { analyzeAtsHeuristics, MIN_CHARS_PER_PAGE_FOR_TEXT_PDF, } from "./ats-heuristics";
export const MAX_RESUME_PAGES = 6;
export const MAX_RESUME_CHARS = 18_000;
export const MAX_JD_PAGES = 10;
export const MAX_JD_PDF_CHARS = 16_000;
export class UnsupportedFileError extends Error {
    constructor(message) {
        super(message);
        this.name = "UnsupportedFileError";
    }
}
export class ScannedPdfError extends Error {
    constructor(pageCount, charsPerPage) {
        super(`Scanned or image-only PDF detected (${charsPerPage} characters/page across ${pageCount} page(s)). Most ATS systems cannot read image-only PDFs—please export a text-selectable PDF or DOCX.`);
        this.name = "ScannedPdfError";
        this.pageCount = pageCount;
        this.charsPerPage = charsPerPage;
    }
}
export function normalizeText(input) {
    return input
        .replace(/\u0000/g, "")
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}
export function sha256(text) {
    return crypto.createHash("sha256").update(text).digest("hex");
}
function extractBasicSections(rawText) {
    const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = rawText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/);
    const linkedinMatch = rawText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s|,]+/i);
    const githubMatch = rawText.match(/https?:\/\/(?:www\.)?github\.com\/[^\s|,]+/i);
    return {
        contact: {
            email: emailMatch?.[0],
            phone: phoneMatch?.[0],
            linkedin: linkedinMatch?.[0],
            github: githubMatch?.[0],
        },
        experience: [],
        skills: [],
        education: [],
        projects: [],
    };
}
/**
 * Validates file signature + size, extracts raw text from PDF or DOCX,
 * rejects image-only scanned PDFs, and computes deterministic ATS heuristics.
 */
export async function extractResumeFromBuffer(buffer) {
    if (buffer.byteLength === 0) {
        throw new UnsupportedFileError("Uploaded file is empty.");
    }
    if (buffer.byteLength > MAX_RESUME_FILE_BYTES) {
        throw new UnsupportedFileError(`File exceeds the ${MAX_RESUME_FILE_BYTES / (1024 * 1024)} MB maximum size.`);
    }
    const fileType = detectResumeFileType(buffer);
    if (!fileType) {
        throw new UnsupportedFileError("Unsupported file format. Please upload a valid PDF or DOCX resume.");
    }
    let rawText = "";
    let pageCount = 1;
    if (fileType === "pdf") {
        const pdfProxy = await getDocumentProxy(new Uint8Array(buffer));
        pageCount = pdfProxy.numPages;
        if (pageCount > MAX_RESUME_PAGES) {
            throw new UnsupportedFileError(`Resume has ${pageCount} pages. Maximum supported length is ${MAX_RESUME_PAGES} pages.`);
        }
        const { text } = await extractText(pdfProxy, { mergePages: true });
        rawText = normalizeText(Array.isArray(text) ? text.join("\n\n") : text);
        const charsPerPage = Math.round(rawText.length / Math.max(1, pageCount));
        if (charsPerPage < MIN_CHARS_PER_PAGE_FOR_TEXT_PDF) {
            throw new ScannedPdfError(pageCount, charsPerPage);
        }
    }
    else {
        const result = await mammoth.extractRawText({ buffer });
        rawText = normalizeText(result.value);
        // Estimate page count (~500 words/page) for DOCX
        const wordCount = rawText.split(/\s+/).filter(Boolean).length;
        pageCount = Math.max(1, Math.ceil(wordCount / 500));
        if (rawText.length < 80) {
            throw new UnsupportedFileError("Could not extract enough readable text from this DOCX file.");
        }
    }
    const boundedText = rawText.slice(0, MAX_RESUME_CHARS);
    const heuristics = analyzeAtsHeuristics(boundedText, pageCount);
    const contentHash = sha256(boundedText.toLowerCase());
    const parsedSections = extractBasicSections(boundedText);
    return {
        fileType,
        rawText: boundedText,
        contentHash,
        pageCount,
        heuristics,
        parsedSections,
    };
}
/**
 * Validates and extracts text from an uploaded Job Description PDF.
 */
export async function extractJobDescriptionFromPdfBuffer(buffer) {
    if (buffer.byteLength === 0) {
        throw new UnsupportedFileError("Uploaded Job Description PDF is empty.");
    }
    if (buffer.byteLength > MAX_RESUME_FILE_BYTES) {
        throw new UnsupportedFileError(`Job Description PDF exceeds the ${MAX_RESUME_FILE_BYTES / (1024 * 1024)} MB maximum size.`);
    }
    const fileType = detectResumeFileType(buffer);
    if (fileType !== "pdf") {
        throw new UnsupportedFileError("Job Description upload only supports valid PDF files.");
    }
    const pdfProxy = await getDocumentProxy(new Uint8Array(buffer));
    const pageCount = pdfProxy.numPages;
    if (pageCount > MAX_JD_PAGES) {
        throw new UnsupportedFileError(`Job Description PDF has ${pageCount} pages. Maximum supported length is ${MAX_JD_PAGES} pages.`);
    }
    const { text } = await extractText(pdfProxy, { mergePages: true });
    const rawText = normalizeText(Array.isArray(text) ? text.join("\n\n") : text);
    const charsPerPage = Math.round(rawText.length / Math.max(1, pageCount));
    if (charsPerPage < MIN_CHARS_PER_PAGE_FOR_TEXT_PDF) {
        throw new ScannedPdfError(pageCount, charsPerPage);
    }
    return {
        rawText: rawText.slice(0, MAX_JD_PDF_CHARS),
        pageCount,
    };
}
