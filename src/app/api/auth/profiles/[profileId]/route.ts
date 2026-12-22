import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/server/auth";
import { problemResponse, safeDbErrorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RouteContext {
  params: Promise<{ profileId: string }>;
}

export async function PATCH(req: Request, context: RouteContext) {
  const { profileId } = await context.params;
  if (!UUID_RE.test(profileId)) {
    return problemResponse(400, "Identificador inválido", "Perfil inválido.");
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return problemResponse(400, "JSON inválido", "Envie os dados em formato JSON.");
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.id, profileId))
      .limit(1);

    if (!existing) {
      return problemResponse(404, "Perfil não encontrado", "Perfil não encontrado.");
    }

    if (existing.passwordHash && body.pin !== undefined) {
      const currentPin = String(body.currentPin ?? "").trim();
      if (!currentPin || !verifyPassword(currentPin, existing.passwordHash)) {
        return problemResponse(
          401,
          "PIN atual incorreto",
          "Informe o PIN atual correto para alterar ou desativar a senha."
        );
      }
    }

    const updates: Partial<typeof users.$inferInsert> = {};

    if (typeof body.name === "string") {
      const cleanName = body.name.trim();
      if (!cleanName || cleanName.length > 60) {
        return problemResponse(422, "Nome inválido", "Informe um nome de até 60 caracteres.");
      }
      updates.name = cleanName;
    }

    if (typeof body.avatarColor === "string") {
      const hex = body.avatarColor.trim();
      if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
        return problemResponse(422, "Cor inválida", "Escolha uma cor válida.");
      }
      updates.avatarColor = hex;
    }

    if (body.pin === null) {
      updates.passwordHash = null;
    } else if (typeof body.pin === "string" && body.pin.length > 0) {
      const cleanPin = body.pin.replace(/\D/g, "");
      if (cleanPin.length < 4 || cleanPin.length > 6) {
        return problemResponse(
          422,
          "PIN inválido",
          "A senha numérica precisa ter entre 4 e 6 dígitos."
        );
      }
      updates.passwordHash = hashPassword(cleanPin);
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, profileId))
      .returning();

    return NextResponse.json(
      {
        profile: {
          id: updated.id,
          username: updated.username,
          name: updated.name,
          avatarColor: updated.avatarColor,
          hasPin: Boolean(updated.passwordHash),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return safeDbErrorResponse("PATCH /api/auth/profiles/[profileId]", err);
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  const { profileId } = await context.params;
  if (!UUID_RE.test(profileId)) {
    return problemResponse(400, "Identificador inválido", "Perfil inválido.");
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.id, profileId))
      .limit(1);

    if (!existing) {
      return problemResponse(404, "Perfil não encontrado", "Perfil não encontrado.");
    }

    if (existing.passwordHash) {
      const currentPin = String(body.currentPin ?? "").trim();
      if (!currentPin || !verifyPassword(currentPin, existing.passwordHash)) {
        return problemResponse(
          401,
          "PIN atual incorreto",
          "Informe o PIN atual correto para excluir este perfil."
        );
      }
    }

    await db.delete(users).where(eq(users.id, profileId));
    return NextResponse.json({ deleted: true, id: profileId }, { status: 200 });
  } catch (err) {
    return safeDbErrorResponse("DELETE /api/auth/profiles/[profileId]", err);
  }
}
