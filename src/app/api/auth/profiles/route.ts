import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { safeDbErrorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: users.id,
        username: users.username,
        name: users.name,
        avatarColor: users.avatarColor,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .orderBy(asc(users.createdAt));

    const profiles = rows.map((row) => ({
      id: row.id,
      username: row.username,
      name: row.name,
      avatarColor: row.avatarColor,
      hasPin: Boolean(row.passwordHash),
    }));

    return NextResponse.json({ profiles }, { status: 200 });
  } catch (err) {
    return safeDbErrorResponse("GET /api/auth/profiles", err);
  }
}
