import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  clearSessionCookie,
  getSessionUser,
  verifyPassword,
} from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export async function PATCH(
  req: Request,
  context: { params: Promise<{ profileId: string }> }
) {
  const sessionUser = await getSessionUser();
  const { profileId } = await context.params;

  if (!sessionUser || sessionUser.id !== profileId) {
    return NextResponse.json({ detail: "Acesso negado." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      avatarColor?: string;
    };

    const updates: Partial<typeof users.$inferInsert> = {};
    if (typeof body.name === "string") {
      const cleanName = body.name.trim();
      if (cleanName.length < 2 || cleanName.length > 50) {
        return NextResponse.json(
          { detail: "O nome deve ter entre 2 e 50 caracteres." },
          { status: 400 }
        );
      }
      updates.name = cleanName;
    }
    if (typeof body.avatarColor === "string" && HEX_COLOR.test(body.avatarColor.trim())) {
      updates.avatarColor = body.avatarColor.trim();
    }

    const db = getDb();
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, profileId))
      .returning({
        id: users.id,
        username: users.username,
        email: users.email,
        name: users.name,
        avatarColor: users.avatarColor,
      });

    if (!updated) {
      return NextResponse.json({ detail: "Conta não encontrada." }, { status: 404 });
    }

    return NextResponse.json({ profile: updated }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/auth/profiles/[profileId] error:", error);
    return NextResponse.json(
      { detail: "Não foi possível atualizar a conta." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ profileId: string }> }
) {
  const sessionUser = await getSessionUser();
  const { profileId } = await context.params;

  if (!sessionUser || sessionUser.id !== profileId) {
    return NextResponse.json({ detail: "Acesso negado." }, { status: 403 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      password?: string;
    };

    const db = getDb();
    const [existing] = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, profileId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ detail: "Conta não encontrada." }, { status: 404 });
    }

    if (existing.passwordHash) {
      const pwd = typeof body.password === "string" ? body.password : "";
      if (!pwd || !verifyPassword(pwd, existing.passwordHash)) {
        return NextResponse.json(
          { detail: "Senha incorreta. Informe sua senha para excluir a conta." },
          { status: 401 }
        );
      }
    }

    await db.delete(users).where(eq(users.id, profileId));

    const res = NextResponse.json({ ok: true }, { status: 200 });
    clearSessionCookie(res, req);
    return res;
  } catch (error) {
    console.error("DELETE /api/auth/profiles/[profileId] error:", error);
    return NextResponse.json(
      { detail: "Não foi possível excluir a conta." },
      { status: 500 }
    );
  }
}
