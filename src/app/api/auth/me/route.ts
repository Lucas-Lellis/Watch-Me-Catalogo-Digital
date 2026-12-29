import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  getSessionUser,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  verifyPassword,
} from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user }, { status: 200 });
}

export async function PATCH(req: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json(
      { detail: "Faça login para atualizar sua conta." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      avatarColor?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    const db = getDb();
    const [existing] = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        name: users.name,
        avatarColor: users.avatarColor,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.id, sessionUser.id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ detail: "Conta não encontrada." }, { status: 404 });
    }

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

    const wantsEmailChange =
      typeof body.email === "string" &&
      normalizeEmail(body.email) !== (existing.email ?? "");
    const wantsPasswordChange =
      typeof body.newPassword === "string" && body.newPassword.length > 0;

    // Se a conta já tem senha, exige senha atual para trocar e-mail ou senha
    if ((wantsEmailChange || wantsPasswordChange) && existing.passwordHash) {
      const currentPwd = typeof body.currentPassword === "string" ? body.currentPassword : "";
      if (!currentPwd || !verifyPassword(currentPwd, existing.passwordHash)) {
        return NextResponse.json(
          { detail: "Senha atual incorreta." },
          { status: 401 }
        );
      }
    }

    if (wantsEmailChange) {
      const cleanEmail = normalizeEmail(body.email!);
      if (!isValidEmail(cleanEmail)) {
        return NextResponse.json(
          { detail: "Informe um e-mail válido." },
          { status: 400 }
        );
      }
      const [taken] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.email, cleanEmail), ne(users.id, existing.id)))
        .limit(1);
      if (taken) {
        return NextResponse.json(
          { detail: "Este e-mail já está em uso por outra conta." },
          { status: 409 }
        );
      }
      updates.email = cleanEmail;
    }

    if (wantsPasswordChange) {
      const pwd = body.newPassword!;
      if (pwd.length < 8 || pwd.length > 128) {
        return NextResponse.json(
          { detail: "A nova senha precisa ter pelo menos 8 caracteres." },
          { status: 400 }
        );
      }
      updates.passwordHash = hashPassword(pwd);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        {
          user: {
            id: existing.id,
            username: existing.username,
            email: existing.email ?? null,
            name: existing.name,
            avatarColor: existing.avatarColor,
            hasPassword: Boolean(existing.passwordHash),
          },
        },
        { status: 200 }
      );
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, existing.id))
      .returning({
        id: users.id,
        username: users.username,
        email: users.email,
        name: users.name,
        avatarColor: users.avatarColor,
        passwordHash: users.passwordHash,
      });

    return NextResponse.json(
      {
        user: {
          id: updated.id,
          username: updated.username,
          email: updated.email ?? null,
          name: updated.name,
          avatarColor: updated.avatarColor,
          hasPassword: Boolean(updated.passwordHash),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/auth/me error:", error);
    return NextResponse.json(
      { detail: "Não foi possível atualizar sua conta." },
      { status: 500 }
    );
  }
}
