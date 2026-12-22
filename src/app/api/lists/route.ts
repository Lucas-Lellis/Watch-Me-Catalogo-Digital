import { asc, desc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { listItems, lists } from "@/db/schema";
import { getSessionUser } from "@/lib/server/auth";
import { problemResponse, safeDbErrorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const CreateListSchema = z.object({
  title: z.string().trim().min(2, "Informe um título para a lista.").max(80),
  description: z.string().trim().max(300).nullable().optional(),
  isPublic: z.boolean().default(true),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(401, "Não autenticado", "Faça login para ver suas listas.");
  }

  try {
    const db = getDb();
    const userLists = await db
      .select()
      .from(lists)
      .where(eq(lists.userId, user.id))
      .orderBy(desc(lists.createdAt));

    if (userLists.length === 0) {
      return NextResponse.json({ lists: [] });
    }

    const ids = userLists.map((l) => l.id);
    const items = await db
      .select()
      .from(listItems)
      .where(inArray(listItems.listId, ids))
      .orderBy(asc(listItems.position), desc(listItems.addedAt));

    const itemsByList = new Map<string, typeof items>();
    for (const item of items) {
      const arr = itemsByList.get(item.listId) ?? [];
      arr.push(item);
      itemsByList.set(item.listId, arr);
    }

    return NextResponse.json({
      lists: userLists.map((l) => ({
        id: l.id,
        title: l.title,
        description: l.description,
        isPublic: l.isPublic,
        createdAt: l.createdAt.toISOString(),
        items: (itemsByList.get(l.id) ?? []).map((it) => ({
          id: it.id,
          mediaType: it.mediaType,
          externalId: it.externalId,
          titleSnapshot: it.titleSnapshot,
          posterSnapshot: it.posterSnapshot,
          position: it.position,
          addedAt: it.addedAt.toISOString(),
        })),
      })),
    });
  } catch (err) {
    return safeDbErrorResponse("GET /api/lists", err);
  }
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return problemResponse(401, "Não autenticado", "Faça login para criar listas.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problemResponse(400, "JSON inválido", "Envie um JSON válido.");
  }

  const parsed = CreateListSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(400, "Dados inválidos", parsed.error.issues[0]?.message || "Dados inválidos.");
  }

  try {
    const db = getDb();
    const [created] = await db
      .insert(lists)
      .values({
        userId: user.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        isPublic: parsed.data.isPublic,
      })
      .returning();

    const res = NextResponse.json(
      {
        list: {
          id: created.id,
          title: created.title,
          description: created.description,
          isPublic: created.isPublic,
          createdAt: created.createdAt.toISOString(),
          items: [],
        },
      },
      { status: 201 }
    );
    res.headers.set("Location", `/api/lists/${created.id}`);
    return res;
  } catch (err) {
    return safeDbErrorResponse("POST /api/lists", err);
  }
}
