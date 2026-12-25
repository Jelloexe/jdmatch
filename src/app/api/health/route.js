import { NextResponse } from "next/server";
export async function GET() {
    return NextResponse.json({
        status: "ok",
        service: "jdmatch",
        timestamp: new Date().toISOString(),
        config: {
            databaseConfigured: Boolean(process.env.DATABASE_URL),
            storageConfigured: Boolean(process.env.R2_ACCOUNT_ID &&
                process.env.R2_ACCESS_KEY_ID &&
                process.env.R2_SECRET_ACCESS_KEY),
            aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
        },
    });
}
