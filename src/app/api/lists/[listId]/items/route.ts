import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { listItems, lists } from "@/db/schema";
import { getSessionUser } from "@/lib/server/auth";
import { problemResponse, safeDbErrorResponse } from "@/lib/server/http";

const AddItemSchema = z.object({
  mediaType: z.enum(["movie", "tv", "anime", "game", "book", "person"]),
  externalId: z.string().trim().min(1).max(64),
  titleSnapshot: z.string().trim().min(1).max(200),
  posterSnapshot: z.string().trim().max(500).nullable().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ listId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(401, "Não autenticado", "Faça login para editar listas.");
  }

  const { listId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problemResponse(400, "JSON inválido", "Envie um JSON válido.");
  }

  const parsed = AddItemSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(400, "Dados inválidos", parsed.error.issues[0]?.message || "Dados inválidos.");
  }

  try {
    const db = getDb();
    const [owned] = await db
      .select({ id: lists.id })
      .from(lists)
      .where(and(eq(lists.id, listId), eq(lists.userId, user.id)))
      .limit(1);

    if (!owned) {
      return problemResponse(404, "Lista não encontrada", "A lista informada não existe.");
    }

    const [item] = await db
      .insert(listItems)
      .values({
        listId,
        mediaType: parsed.data.mediaType,
        externalId: parsed.data.externalId,
        titleSnapshot: parsed.data.titleSnapshot,
        posterSnapshot: parsed.data.posterSnapshot ?? null,
      })
      .onConflictDoUpdate({
        target: [listItems.listId, listItems.mediaType, listItems.externalId],
        set: {
          titleSnapshot: parsed.data.titleSnapshot,
          posterSnapshot: parsed.data.posterSnapshot ?? null,
        },
      })
      .returning();

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return safeDbErrorResponse("POST /api/lists/[listId]/items", err);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ listId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(401, "Não autenticado", "Faça login para editar listas.");
  }

  const { listId } = await context.params;
  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("itemId");
  if (!itemId) {
    return problemResponse(400, "itemId obrigatório", "Informe itemId para remover.");
  }

  try {
    const db = getDb();
    const [owned] = await db
      .select({ id: lists.id })
      .from(lists)
      .where(and(eq(lists.id, listId), eq(lists.userId, user.id)))
      .limit(1);

    if (!owned) {
      return problemResponse(404, "Lista não encontrada", "A lista informada não existe.");
    }

    await db
      .delete(listItems)
      .where(and(eq(listItems.id, itemId), eq(listItems.listId, listId)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return safeDbErrorResponse("DELETE /api/lists/[listId]/items", err);
  }
}
