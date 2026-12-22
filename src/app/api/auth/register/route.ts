import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { attachSessionCookie, hashPassword } from "@/lib/server/auth";
import { checkRateLimit, problemResponse, safeDbErrorResponse } from "@/lib/server/http";

const RegisterSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Usuário deve ter pelo menos 2 caracteres.")
    .max(32, "Usuário deve ter no máximo 32 caracteres.")
    .regex(/^[a-z0-9._-]+$/, "Use apenas letras, números, ponto, traço ou sublinhado."),
  name: z.string().trim().min(1, "Informe seu nome.").max(60),
  pin: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, "A senha numérica precisa ter entre 4 e 6 dígitos.")
    .nullable()
    .optional(),
  password: z.string().min(4).max(64).nullable().optional(),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return problemResponse(429, "Muitas tentativas", "Aguarde alguns segundos e tente novamente.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problemResponse(400, "JSON inválido", "Envie os dados em formato JSON.");
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(
      400,
      "Dados inválidos",
      parsed.error.issues[0]?.message || "Verifique os campos informados."
    );
  }

  const secret = parsed.data.pin ?? parsed.data.password ?? null;

  try {
    const db = getDb();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, parsed.data.username))
      .limit(1);

    if (existing.length > 0) {
      return problemResponse(409, "Usuário já existe", "Escolha outro nome de usuário.");
    }

    const [created] = await db
      .insert(users)
      .values({
        username: parsed.data.username,
        name: parsed.data.name,
        passwordHash: secret ? hashPassword(secret) : null,
        avatarColor: parsed.data.avatarColor || "#2563EB",
      })
      .returning({
        id: users.id,
        username: users.username,
        name: users.name,
        avatarColor: users.avatarColor,
      });

    const res = NextResponse.json({ user: created }, { status: 201 });
    res.headers.set("Location", `/api/auth/me`);
    attachSessionCookie(res, created.id, req);
    return res;
  } catch (err) {
    return safeDbErrorResponse("POST /api/auth/register", err);
  }
}
