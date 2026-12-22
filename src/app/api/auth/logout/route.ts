import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/server/auth";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookie(res, req);
  return res;
}
