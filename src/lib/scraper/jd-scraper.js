import * as cheerio from "cheerio";
import dns from "dns/promises";
import net from "net";
import { normalizeText } from "@/lib/parser/extract";
const MAX_SCRAPE_BYTES = 2 * 1024 * 1024; // 2 MB
const SCRAPE_TIMEOUT_MS = 6_000;
const MAX_REDIRECTS = 3;
export const MAX_JD_CHARS = 16_000;
export class JdScrapeError extends Error {
    constructor(message, statusCode = 422) {
        super(message);
        this.name = "JdScrapeError";
        this.statusCode = statusCode;
    }
}
/**
 * Returns true if an IPv4 or IPv6 address belongs to loopback, private,
 * link-local, or cloud metadata ranges (SSRF protection).
 */
export function isPrivateOrReservedIp(ip) {
    const version = net.isIP(ip);
    if (version === 4) {
        const parts = ip.split(".").map(Number);
        if (parts.length !== 4 || parts.some((n) => Number.isNaN(n)))
            return true;
        const [a, b] = parts;
        if (a === 0 || a === 10 || a === 127)
            return true; // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
        if (a === 169 && b === 254)
            return true; // Link-local & AWS/GCP metadata 169.254.169.254
        if (a === 172 && b >= 16 && b <= 31)
            return true; // 172.16.0.0/12
        if (a === 192 && b === 168)
            return true; // 192.168.0.0/16
        if (a === 100 && b >= 64 && b <= 127)
            return true; // CGNAT 100.64.0.0/10
        if (a >= 224)
            return true; // Multicast & reserved
        return false;
    }
    if (version === 6) {
        const normalized = ip.toLowerCase();
        // IPv4-mapped IPv6 in dotted form (e.g., ::ffff:127.0.0.1 or ::ffff:172.16.0.1)
        if (normalized.startsWith("::ffff:")) {
            const mapped = normalized.slice("::ffff:".length);
            if (net.isIP(mapped) === 4) {
                return isPrivateOrReservedIp(mapped);
            }
            // Hex form ::ffff:XXYY:ZZWW -> convert to dotted IPv4
            const hexParts = mapped.split(":");
            if (hexParts.length === 2) {
                const hi = parseInt(hexParts[0], 16);
                const lo = parseInt(hexParts[1], 16);
                if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
                    const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
                    return isPrivateOrReservedIp(ipv4);
                }
            }
            return true;
        }
        if (normalized === "::1" ||
            normalized === "::" ||
            normalized.startsWith("fc") ||
            normalized.startsWith("fd") ||
            normalized.startsWith("fe8") ||
            normalized.startsWith("fe9") ||
            normalized.startsWith("fea") ||
            normalized.startsWith("feb") ||
            normalized.startsWith("ff")) {
            return true;
        }
        return false;
    }
    return true;
}
export async function validateSafeJobUrl(rawUrl) {
    let parsed;
    try {
        parsed = new URL(rawUrl);
    }
    catch {
        throw new JdScrapeError("Invalid job posting URL.", 400);
    }
    if (parsed.protocol !== "https:") {
        throw new JdScrapeError("Only HTTPS job posting URLs are supported for security.", 400);
    }
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === "localhost" ||
        hostname.endsWith(".local") ||
        hostname.endsWith(".internal")) {
        throw new JdScrapeError("Private or local URLs are not allowed.", 400);
    }
    if (net.isIP(hostname) !== 0) {
        if (isPrivateOrReservedIp(hostname)) {
            throw new JdScrapeError("Private IP addresses are not allowed.", 400);
        }
        return parsed;
    }
    const records = await dns.lookup(hostname, { all: true }).catch(() => {
        throw new JdScrapeError("Could not resolve hostname for the provided URL.", 422);
    });
    if (records.length === 0 || records.some((r) => isPrivateOrReservedIp(r.address))) {
        throw new JdScrapeError("The provided URL resolves to a restricted network address.", 400);
    }
    return parsed;
}
export async function scrapeJobDescriptionFromUrl(rawUrl) {
    let currentUrl = await validateSafeJobUrl(rawUrl);
    let response = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const res = await fetch(currentUrl.toString(), {
            method: "GET",
            redirect: "manual",
            signal: AbortSignal.timeout(SCRAPE_TIMEOUT_MS),
            headers: {
                "User-Agent": "Mozilla/5.0 (compatible; JDMatchBot/1.0; +https://jdmatch.app)",
                Accept: "text/html,application/xhtml+xml",
            },
        }).catch(() => {
            throw new JdScrapeError("Timed out or failed to fetch the job posting URL. Please paste the job description text directly.");
        });
        if (res.status >= 300 && res.status < 400) {
            const location = res.headers.get("location");
            if (!location) {
                throw new JdScrapeError("Job URL returned an invalid redirect. Please paste the job description text directly.");
            }
            if (hop === MAX_REDIRECTS) {
                throw new JdScrapeError("Job URL redirected too many times. Please paste the job description text directly.");
            }
            const nextUrl = new URL(location, currentUrl);
            currentUrl = await validateSafeJobUrl(nextUrl.toString());
            continue;
        }
        response = res;
        break;
    }
    if (!response) {
        throw new JdScrapeError("Could not fetch the job posting URL. Please paste the job description text directly.");
    }
    if (response.status === 401 || response.status === 403 || response.status === 429) {
        throw new JdScrapeError("This job board blocks automated fetching (e.g., LinkedIn or Workday). Please copy and paste the Job Description text instead.");
    }
    if (!response.ok) {
        throw new JdScrapeError(`Failed to load job URL (HTTP ${response.status}). Please paste the job description text directly.`);
    }
    const contentLength = Number(response.headers.get("content-length") ?? "0");
    if (contentLength > MAX_SCRAPE_BYTES) {
        throw new JdScrapeError("Job posting page is too large to parse.");
    }
    const html = (await response.text()).slice(0, MAX_SCRAPE_BYTES);
    const $ = cheerio.load(html);
    const pageTitle = $("title").first().text().trim() || undefined;
    // Strip non-content chrome
    $("script, style, noscript, svg, iframe, nav, footer, header, form").remove();
    const mainCandidate = $("main").text() || $("article").text() || $("body").text() || "";
    const cleaned = normalizeText(mainCandidate).slice(0, MAX_JD_CHARS);
    if (cleaned.length < 150) {
        throw new JdScrapeError("Could not extract enough job description text from this URL (it may require JavaScript or login). Please paste the JD text directly.");
    }
    return { text: cleaned, pageTitle };
}
