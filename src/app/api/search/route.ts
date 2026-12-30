import { NextResponse } from "next/server";
import { searchUnifiedCatalog } from "@/lib/catalog";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (!q) {
    return NextResponse.json({
      movies: [],
      tv: [],
      anime: [],
      games: [],
      books: [],
      people: [],
      total: 0,
    });
  }
  const results = await searchUnifiedCatalog(q);
  return NextResponse.json(results);
}
