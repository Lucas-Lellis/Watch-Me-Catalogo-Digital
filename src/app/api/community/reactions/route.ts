import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { mediaLogs, reviewReactions } from "@/db/schema";
import { getSessionUser } from "@/lib/server/auth";
import { problemResponse, safeDbErrorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const ToggleReactionSchema = z.object({
  logId: z.string().uuid("ID de review inválido."),
  reaction: z.enum(["helpful", "funny", "insightful"]),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(
      401,
      "Não autenticado",
      "Entre na sua conta para reagir às reviews da comunidade."
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problemResponse(400, "JSON inválido", "Envie um JSON válido.");
  }

  const parsed = ToggleReactionSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(
      400,
      "Dados inválidos",
      parsed.error.issues[0]?.message || "Verifique os dados enviados."
    );
  }

  const { logId, reaction } = parsed.data;

  try {
    const db = getDb();

    const [logExists] = await db
      .select({ id: mediaLogs.id })
      .from(mediaLogs)
      .where(eq(mediaLogs.id, logId))
      .limit(1);

    if (!logExists) {
      return problemResponse(404, "Review não encontrada", "O registro não existe mais.");
    }

    const [existing] = await db
      .select({ id: reviewReactions.id })
      .from(reviewReactions)
      .where(
        and(
          eq(reviewReactions.logId, logId),
          eq(reviewReactions.userId, user.id),
          eq(reviewReactions.reaction, reaction)
        )
      )
      .limit(1);

    let active: boolean;
    if (existing) {
      await db.delete(reviewReactions).where(eq(reviewReactions.id, existing.id));
      active = false;
    } else {
      await db.insert(reviewReactions).values({
        logId,
        userId: user.id,
        reaction,
      });
      active = true;
    }

    const allForLog = await db
      .select({
        userId: reviewReactions.userId,
        reaction: reviewReactions.reaction,
      })
      .from(reviewReactions)
      .where(eq(reviewReactions.logId, logId));

    const reactions = { helpful: 0, funny: 0, insightful: 0 };
    const viewerReactions: Array<"helpful" | "funny" | "insightful"> = [];

    for (const r of allForLog) {
      if (r.reaction === "helpful" || r.reaction === "funny" || r.reaction === "insightful") {
        reactions[r.reaction] += 1;
        if (r.userId === user.id && !viewerReactions.includes(r.reaction)) {
          viewerReactions.push(r.reaction);
        }
      }
    }

    return NextResponse.json({ logId, reaction, active, reactions, viewerReactions });
  } catch (err) {
    return safeDbErrorResponse("POST /api/community/reactions", err);
  }
}
