import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { mediaLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/server/auth";
import { problemResponse, safeDbErrorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const UpsertLogSchema = z.object({
  mediaType: z.enum(["movie", "tv", "anime", "game", "book", "person"]),
  externalId: z.string().trim().min(1).max(64),
  titleSnapshot: z.string().trim().min(1).max(200),
  posterSnapshot: z.string().trim().max(500).nullable().optional(),
  status: z.enum(["completed", "in_progress", "backlog", "dropped"]).default("completed"),
  rating: z
    .number()
    .min(0.5)
    .max(5)
    .refine((v) => Math.round(v * 2) === v * 2, "A nota deve ser múltipla de 0.5.")
    .nullable()
    .optional(),
  review: z.string().trim().max(1200).nullable().optional(),
  isFavorite: z.boolean().default(false),
  progressCurrent: z.number().int().min(0).max(100000).optional(),
  progressTotal: z.number().int().min(1).max(100000).nullable().optional(),
  loggedAt: z.string().datetime().optional(),
});

function serializeLog(row: typeof mediaLogs.$inferSelect) {
  return {
    id: row.id,
    mediaType: row.mediaType,
    externalId: row.externalId,
    titleSnapshot: row.titleSnapshot,
    posterSnapshot: row.posterSnapshot,
    status: row.status,
    rating: row.rating !== null ? Number(row.rating) : null,
    review: row.review,
    isFavorite: row.isFavorite,
    progressCurrent: row.progressCurrent ?? 0,
    progressTotal: row.progressTotal ?? null,
    loggedAt: row.loggedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(401, "Não autenticado", "Faça login para ver seu diário.");
  }

  const { searchParams } = new URL(req.url);
  const mediaType = searchParams.get("mediaType");
  const externalId = searchParams.get("externalId");

  try {
    const db = getDb();
    if (mediaType && externalId) {
      const [row] = await db
        .select()
        .from(mediaLogs)
        .where(
          and(
            eq(mediaLogs.userId, user.id),
            eq(mediaLogs.mediaType, mediaType),
            eq(mediaLogs.externalId, externalId)
          )
        )
        .limit(1);
      return NextResponse.json({ log: row ? serializeLog(row) : null });
    }

    const rows = await db
      .select()
      .from(mediaLogs)
      .where(eq(mediaLogs.userId, user.id))
      .orderBy(desc(mediaLogs.updatedAt))
      .limit(100);

    return NextResponse.json({ logs: rows.map(serializeLog) });
  } catch (err) {
    return safeDbErrorResponse("GET /api/logs", err);
  }
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(401, "Não autenticado", "Faça login para registrar no diário.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problemResponse(400, "JSON inválido", "Envie um JSON válido.");
  }

  const parsed = UpsertLogSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(
      400,
      "Dados inválidos",
      parsed.error.issues[0]?.message || "Verifique os campos do registro."
    );
  }

  const d = parsed.data;
  const now = new Date();
  const loggedDate = d.loggedAt ? new Date(d.loggedAt) : now;

  try {
    const db = getDb();
    const [saved] = await db
      .insert(mediaLogs)
      .values({
        userId: user.id,
        mediaType: d.mediaType,
        externalId: d.externalId,
        titleSnapshot: d.titleSnapshot,
        posterSnapshot: d.posterSnapshot ?? null,
        status: d.status,
        rating: d.rating != null ? d.rating.toFixed(1) : null,
        review: d.review?.trim() || null,
        isFavorite: d.isFavorite,
        progressCurrent: d.progressCurrent ?? 0,
        progressTotal: d.progressTotal ?? null,
        loggedAt: loggedDate,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [mediaLogs.userId, mediaLogs.mediaType, mediaLogs.externalId],
        set: {
          titleSnapshot: d.titleSnapshot,
          posterSnapshot: d.posterSnapshot ?? null,
          status: d.status,
          rating: d.rating != null ? d.rating.toFixed(1) : null,
          review: d.review?.trim() || null,
          isFavorite: d.isFavorite,
          ...(d.progressCurrent !== undefined ? { progressCurrent: d.progressCurrent } : {}),
          ...(d.progressTotal !== undefined ? { progressTotal: d.progressTotal } : {}),
          loggedAt: loggedDate,
          updatedAt: now,
        },
      })
      .returning();

    const res = NextResponse.json({ log: serializeLog(saved) }, { status: 201 });
    res.headers.set("Location", `/api/logs/${saved.id}`);
    return res;
  } catch (err) {
    return safeDbErrorResponse("POST /api/logs", err);
  }
}
