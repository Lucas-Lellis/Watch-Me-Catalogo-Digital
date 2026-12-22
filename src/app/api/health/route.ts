import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json(
      {
        status: "ok",
        database: "neon-postgres",
        tmdbConfigured: Boolean(process.env.TMDB_API_KEY?.trim()),
        rawgConfigured: Boolean(process.env.RAWG_API_KEY?.trim()),
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[GET /api/health] Database healthcheck failed:", err);
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
