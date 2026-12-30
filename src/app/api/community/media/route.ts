import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/auth";
import { getMediaCommunityBreakdown } from "@/lib/server/community";
import { problemResponse } from "@/lib/server/http";
import type { MediaType } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_TYPES = new Set<MediaType>(["movie", "tv", "anime", "game", "book", "person"]);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawType = searchParams.get("mediaType") as MediaType | null;
  const externalId = searchParams.get("externalId")?.trim();
  const rawApiRating = searchParams.get("apiRating");

  if (!rawType || !VALID_TYPES.has(rawType) || !externalId) {
    return problemResponse(
      400,
      "Parâmetros inválidos",
      "Informe mediaType válido e externalId."
    );
  }

  const parsedApiRating =
    rawApiRating !== null && rawApiRating !== "" && Number.isFinite(Number(rawApiRating))
      ? Number(rawApiRating)
      : null;

  const user = await getSessionUser();
  const breakdown = await getMediaCommunityBreakdown({
    mediaType: rawType,
    externalId,
    apiRating: parsedApiRating,
    viewerUserId: user?.id ?? null,
  });

  return NextResponse.json(breakdown);
}
