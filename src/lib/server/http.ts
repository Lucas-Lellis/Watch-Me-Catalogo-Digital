import { NextResponse } from "next/server";

export function problemResponse(
  status: number,
  title: string,
  detail: string,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      type: `https://catalogo-midia.local/errors/${status}`,
      title,
      status,
      detail,
      ...extra,
    },
    { status }
  );
}

export function safeDbErrorResponse(context: string, err: unknown) {
  console.error(`[${context}]`, err);
  return problemResponse(
    500,
    "Erro interno no servidor",
    "Não foi possível processar a operação no momento. Tente novamente."
  );
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests = 20,
  windowMs = 60_000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (bucket.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
