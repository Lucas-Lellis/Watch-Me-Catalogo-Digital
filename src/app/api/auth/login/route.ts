import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  attachSessionCookie,
  normalizeEmail,
  verifyPassword,
} from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      identifier?: string;
      password?: string;
    };

    const rawIdentifier = String(body.email ?? body.identifier ?? "").trim();
    const password = String(body.password ?? "");

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { detail: "Informe seu e-mail e sua senha." },
        { status: 400 }
      );
    }

    const db = getDb();
    const isEmailLookup = rawIdentifier.includes("@");
    const lookupValue = normalizeEmail(rawIdentifier);

    const [user] = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        name: users.name,
        avatarColor: users.avatarColor,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(
        isEmailLookup
          ? eq(users.email, lookupValue)
          : eq(users.username, lookupValue)
      )
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { detail: "E-mail ou senha inválidos." },
        { status: 401 }
      );
    }

    if (!user.passwordHash) {
      return NextResponse.json(
        {
          code: "LEGACY_ACCOUNT_NEEDS_SETUP",
          detail:
            "Esta conta antiga ainda não possui e-mail e senha definidos. Acesse Diário & Listas no dispositivo já conectado para finalizar o cadastro.",
        },
        { status: 403 }
      );
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { detail: "E-mail ou senha inválidos." },
        { status: 401 }
      );
    }

    const res = NextResponse.json(
      {
        user: {
          id: user.id,
          username: user.username,
          email: user.email ?? null,
          name: user.name,
          avatarColor: user.avatarColor,
          hasPassword: true,
        },
      },
      { status: 200 }
    );
    attachSessionCookie(res, user.id, req);
    return res;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { detail: "Não foi possível entrar agora. Tente novamente." },
      { status: 500 }
    );
  }
}
