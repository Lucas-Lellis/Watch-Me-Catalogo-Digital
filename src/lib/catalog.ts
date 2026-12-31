import type { CatalogCategory, RankingKind, UnifiedMediaItem } from "@/lib/types";
import { getJikanAnime, searchJikanAnime } from "@/lib/anime";
import { getOpenLibraryBooks, searchOpenLibraryBooks } from "@/lib/books";
import { getRawgGames, hasRawgKey, searchRawgGames } from "@/lib/rawg";
import { enrichMediaItemsWithCommunity } from "@/lib/server/community";
import {
  getTmdbMovies,
  getTmdbPeople,
  getTmdbTv,
  hasTmdbKey,
  searchTmdbMulti,
} from "@/lib/tmdb";

interface CatalogCacheEntry {
  expiresAt: number;
  data: {
    items: UnifiedMediaItem[];
    hasMore: boolean;
    liveSource: boolean;
  };
}

const CATALOG_CACHE_TTL_MS = 10 * 60 * 1000;
const CATALOG_CACHE_MAX = 80;

const globalForCatalogCache = globalThis as unknown as {
  __watchMeCatalogCache?: Map<string, CatalogCacheEntry>;
};

function getCatalogCache(): Map<string, CatalogCacheEntry> {
  if (!globalForCatalogCache.__watchMeCatalogCache) {
    globalForCatalogCache.__watchMeCatalogCache = new Map();
  }
  return globalForCatalogCache.__watchMeCatalogCache;
}

export async function getCatalogByCategory(
  category: CatalogCategory,
  ranking: RankingKind = "top_rated",
  page = 1,
  genre?: string,
  year?: string
): Promise<{
  items: UnifiedMediaItem[];
  hasMore: boolean;
  liveSource: boolean;
}> {
  const safePage = Math.max(1, Math.min(20, Math.floor(page) || 1));
  const cleanGenre = genre && genre !== "Todos" ? genre : undefined;
  const cleanYear = year && year !== "all" ? year : undefined;

  const cacheKey = `${category}|${ranking}|${safePage}|${cleanGenre ?? ""}|${cleanYear ?? ""}`;
  const cache = getCatalogCache();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let result: {
    items: UnifiedMediaItem[];
    hasMore: boolean;
    liveSource: boolean;
  };

  if (category === "movie") {
    const res = await getTmdbMovies(ranking, safePage, cleanGenre, cleanYear);
    result = {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: hasTmdbKey(),
    };
  } else if (category === "tv") {
    const res = await getTmdbTv(ranking, safePage, cleanGenre, cleanYear);
    result = {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: hasTmdbKey(),
    };
  } else if (category === "anime") {
    const res = await getJikanAnime(ranking, safePage, cleanGenre, cleanYear);
    result = {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: true,
    };
  } else if (category === "game") {
    const res = await getRawgGames(ranking, safePage, cleanGenre, cleanYear);
    result = {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: hasRawgKey(),
    };
  } else if (category === "book") {
    const res = await getOpenLibraryBooks(ranking, safePage, cleanGenre, cleanYear);
    result = {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: true,
    };
  } else {
    const res = await getTmdbPeople(category, ranking, safePage);
    result = { ...res, liveSource: hasTmdbKey() };
  }

  if (result.items.length > 0) {
    if (cache.size >= CATALOG_CACHE_MAX) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(cacheKey, {
      expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
      data: result,
    });
  }

  return result;
}

export async function searchUnifiedCatalog(query: string) {
  const [tmdb, anime, games, books] = await Promise.all([
    searchTmdbMulti(query),
    searchJikanAnime(query),
    searchRawgGames(query),
    searchOpenLibraryBooks(query),
  ]);
  return {
    movies: tmdb.movies,
    tv: tmdb.tv,
    anime,
    games,
    books,
    people: tmdb.people,
    total:
      tmdb.movies.length +
      tmdb.tv.length +
      anime.length +
      games.length +
      books.length +
      tmdb.people.length,
  };
}
