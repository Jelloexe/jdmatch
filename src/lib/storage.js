import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client, } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";
export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // PK\x03\x04 (DOCX is a ZIP archive)
/**
 * Validates file signature using magic bytes rather than trusting MIME/extension.
 */
export function detectResumeFileType(buffer) {
    if (buffer.length >= PDF_MAGIC.length && buffer.subarray(0, 5).equals(PDF_MAGIC)) {
        return "pdf";
    }
    if (buffer.length >= ZIP_MAGIC.length && buffer.subarray(0, 4).equals(ZIP_MAGIC)) {
        return "docx";
    }
    return null;
}
let cachedR2Client = null;
export function isR2Configured() {
    return Boolean(process.env.R2_ACCOUNT_ID &&
        process.env.R2_ACCESS_KEY_ID &&
        process.env.R2_SECRET_ACCESS_KEY);
}
function getR2Config() {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucketName = process.env.R2_BUCKET_NAME ?? "jdmatch-resumes";
    if (!accountId || !accessKeyId || !secretAccessKey) {
        throw new Error("Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) are not configured.");
    }
    return { accountId, accessKeyId, secretAccessKey, bucketName };
}
function getR2Client() {
    if (cachedR2Client)
        return cachedR2Client;
    const { accountId, accessKeyId, secretAccessKey } = getR2Config();
    cachedR2Client = new S3Client({
        region: "auto",
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: {
            accessKeyId,
            secretAccessKey,
        },
    });
    return cachedR2Client;
}
export function buildResumeStorageKey(userId, fileType) {
    const randomId = crypto.randomUUID();
    return `resumes/${userId}/${randomId}.${fileType}`;
}
export async function uploadResumeObject(params) {
    if (params.buffer.byteLength > MAX_RESUME_FILE_BYTES) {
        throw new Error("Resume file exceeds the 5 MB limit.");
    }
    const detectedType = detectResumeFileType(params.buffer);
    if (detectedType !== params.fileType) {
        throw new Error(`File signature mismatch: expected ${params.fileType.toUpperCase()} file.`);
    }
    const { bucketName } = getR2Config();
    const client = getR2Client();
    const storageKey = buildResumeStorageKey(params.userId, params.fileType);
    const contentType = params.fileType === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    await client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: storageKey,
        Body: params.buffer,
        ContentType: contentType,
        Metadata: {
            originalFileName: encodeURIComponent(params.originalFileName),
        },
    }));
    return { storageKey };
}
export async function getResumePresignedDownloadUrl(storageKey, expiresInSeconds = 300) {
    const { bucketName } = getR2Config();
    const client = getR2Client();
    return getSignedUrl(client, new GetObjectCommand({
        Bucket: bucketName,
        Key: storageKey,
    }), { expiresIn: expiresInSeconds });
}
export async function deleteResumeObject(storageKey) {
    const { bucketName } = getR2Config();
    const client = getR2Client();
    await client.send(new DeleteObjectCommand({
        Bucket: bucketName,
        Key: storageKey,
    }));
}
