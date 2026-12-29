import crypto from "crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  attachSessionCookie,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  slugifyUsernameBase,
} from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

async function pickUniqueUsername(db: ReturnType<typeof getDb>, seed: string): Promise<string> {
  const base = slugifyUsernameBase(seed);
  const [firstHit] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, base))
    .limit(1);

  if (!firstHit) return base;

  for (let i = 0; i < 6; i++) {
    const suffix = crypto.randomBytes(2).toString("hex");
    const candidate = `${base.slice(0, 20)}.${suffix}`;
    const [hit] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, candidate))
      .limit(1);
    if (!hit) return candidate;
  }

  return `${base.slice(0, 16)}.${Date.now().toString(36)}`;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      avatarColor?: string;
    };

    const name = String(body.name ?? "").trim();
    const email = normalizeEmail(String(body.email ?? ""));
    const password = String(body.password ?? "");
    const rawColor = String(body.avatarColor ?? "").trim();
    const avatarColor = HEX_COLOR.test(rawColor) ? rawColor : "#0066FF";

    if (name.length < 2 || name.length > 50) {
      return NextResponse.json(
        { detail: "Informe seu nome (entre 2 e 50 caracteres)." },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { detail: "Informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { detail: "A senha precisa ter pelo menos 8 caracteres." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existingEmail] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingEmail) {
      return NextResponse.json(
        { detail: "Já existe uma conta cadastrada com este e-mail." },
        { status: 409 }
      );
    }

    const username = await pickUniqueUsername(db, name || email.split("@")[0]);

    const [created] = await db
      .insert(users)
      .values({
        username,
        email,
        name,
        passwordHash: hashPassword(password),
        avatarColor,
      })
      .returning({
        id: users.id,
        username: users.username,
        email: users.email,
        name: users.name,
        avatarColor: users.avatarColor,
      });

    const res = NextResponse.json(
      {
        user: {
          ...created,
          email: created.email ?? email,
          hasPassword: true,
        },
      },
      { status: 201 }
    );
    attachSessionCookie(res, created.id, req);
    return res;
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { detail: "Não foi possível criar sua conta. Tente novamente." },
      { status: 500 }
    );
  }
}
