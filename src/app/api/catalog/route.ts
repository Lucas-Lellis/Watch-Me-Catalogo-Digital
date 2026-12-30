import { NextResponse } from "next/server";
import { getCatalogByCategory } from "@/lib/catalog";
import type { CatalogCategory, RankingKind } from "@/lib/types";

const VALID_CATEGORIES = new Set<CatalogCategory>([
  "movie",
  "tv",
  "anime",
  "game",
  "book",
  "actor",
  "director",
]);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawCategory = (searchParams.get("category") || "movie") as CatalogCategory;
  const category: CatalogCategory = VALID_CATEGORIES.has(rawCategory)
    ? rawCategory
    : "movie";
  const ranking: RankingKind =
    searchParams.get("ranking") === "popular" ? "popular" : "top_rated";
  const page = Number(searchParams.get("page") || "1") || 1;
  const genre = searchParams.get("genre") || undefined;
  const year = searchParams.get("year") || undefined;

  const { items, hasMore, liveSource } = await getCatalogByCategory(
    category,
    ranking,
    page,
    genre,
    year
  );
  return NextResponse.json(
    { items, hasMore, page, category, ranking, liveSource },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
      },
    }
  );
}
