import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { mediaLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/server/auth";
import { problemResponse, safeDbErrorResponse } from "@/lib/server/http";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(401, "Não autenticado", "Faça login para remover registros.");
  }
  const { id } = await context.params;
  try {
    const db = getDb();
    await db
      .delete(mediaLogs)
      .where(and(eq(mediaLogs.id, id), eq(mediaLogs.userId, user.id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return safeDbErrorResponse("DELETE /api/logs/[id]", err);
  }
}
