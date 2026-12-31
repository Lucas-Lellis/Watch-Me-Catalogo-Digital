import crypto from "crypto";
import { sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  attachSessionCookie,
  hashPassword,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/server/auth";

const GHOST_EMAIL_COOKIE = "wm_ghost_email";

export const dynamic = "force-dynamic";

function verifyGhostSsoToken(token: string): {
  email: string;
  name: string;
  avatarColor: string;
} | null {
  const secret = process.env.GHOST_SSO_SECRET?.trim();
  if (!secret || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as {
      email?: string;
      name?: string;
      avatarColor?: string;
      exp?: number;
    };
    if (!payload.email || typeof payload.exp !== "number") return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      email: payload.email.trim().toLowerCase(),
      name: (payload.name || payload.email.split("@")[0]).trim().slice(0, 40),
      avatarColor: payload.avatarColor || "#0066FF",
    };
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const nextRaw = url.searchParams.get("next") ?? "/";
  const safeNext = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";

  const claims = verifyGhostSsoToken(token);
  if (!claims) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Fast-path sem consulta ao banco: se já existe sessão válida para o mesmo e-mail, redireciona na hora (~10ms)
  const cookieStore = await cookies();
  const existingSession = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const existingGhostEmail = cookieStore.get(GHOST_EMAIL_COOKIE)?.value;
  if (
    existingSession &&
    existingGhostEmail === claims.email &&
    verifySessionToken(existingSession)
  ) {
    return NextResponse.redirect(new URL(safeNext, req.url));
  }

  try {
    const db = getDb();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`LOWER(${users.email}) = ${claims.email}`)
      .limit(1);

    let userId = existing[0]?.id;
    if (!userId) {
      const baseSlug = claims.email
        .split("@")[0]
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 18) || "user";
      const username = `${baseSlug}_${crypto.randomBytes(2).toString("hex")}`;
      const randomPwd = crypto.randomBytes(24).toString("hex");
      const [created] = await db
        .insert(users)
        .values({
          username,
          email: claims.email,
          name: claims.name,
          passwordHash: hashPassword(randomPwd),
          avatarColor: claims.avatarColor,
        })
        .returning({ id: users.id });
      userId = created.id;
    }

    const res = NextResponse.redirect(new URL(safeNext, req.url));
    attachSessionCookie(res, userId, req);
    res.cookies.set(GHOST_EMAIL_COOKIE, claims.email, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error("Watch Me /api/auth/sso error:", err);
    return NextResponse.redirect(new URL("/login", req.url));
  }
}
