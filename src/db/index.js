import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
let cachedDb = null;
/**
 * Returns a lazily initialized Drizzle client backed by Neon serverless HTTP.
 * Lazy initialization ensures Next.js builds do not fail when DATABASE_URL
 * is absent at build time.
 */
export function getDb() {
    if (cachedDb)
        return cachedDb;
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error("DATABASE_URL is not configured. Copy .env.example to .env.local and set DATABASE_URL.");
    }
    const sql = neon(databaseUrl);
    cachedDb = drizzle(sql, { schema });
    return cachedDb;
}
export * from "./schema";
