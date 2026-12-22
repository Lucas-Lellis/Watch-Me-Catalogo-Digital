import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { attachSessionCookie, verifyPassword } from "@/lib/server/auth";
import { checkRateLimit, problemResponse, safeDbErrorResponse } from "@/lib/server/http";

const LoginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Informe seu usuário."),
  pin: z.string().nullable().optional(),
  password: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return problemResponse(429, "Muitas tentativas", "Aguarde um instante antes de tentar novamente.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problemResponse(400, "JSON inválido", "Envie os dados em formato JSON.");
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(400, "Dados inválidos", parsed.error.issues[0]?.message || "Campos inválidos.");
  }

  const secret = parsed.data.pin ?? parsed.data.password ?? "";

  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.username, parsed.data.username))
      .limit(1);

    if (!row) {
      return problemResponse(401, "Credenciais inválidas", "Perfil não encontrado.");
    }

    if (row.passwordHash) {
      if (!secret || !verifyPassword(secret, row.passwordHash)) {
        return problemResponse(401, "PIN incorreto", "PIN incorreto. Tente novamente.");
      }
    }

    const res = NextResponse.json(
      {
        user: {
          id: row.id,
          username: row.username,
          name: row.name,
          avatarColor: row.avatarColor,
        },
      },
      { status: 200 }
    );
    attachSessionCookie(res, row.id, req);
    return res;
  } catch (err) {
    return safeDbErrorResponse("POST /api/auth/login", err);
  }
}
