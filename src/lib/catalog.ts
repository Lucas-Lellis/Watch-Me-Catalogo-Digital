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

  if (category === "movie") {
    const res = await getTmdbMovies(ranking, safePage, cleanGenre, cleanYear);
    return {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: hasTmdbKey(),
    };
  }
  if (category === "tv") {
    const res = await getTmdbTv(ranking, safePage, cleanGenre, cleanYear);
    return {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: hasTmdbKey(),
    };
  }
  if (category === "anime") {
    const res = await getJikanAnime(ranking, safePage, cleanGenre, cleanYear);
    return {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: true,
    };
  }
  if (category === "game") {
    const res = await getRawgGames(ranking, safePage, cleanGenre, cleanYear);
    return {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: hasRawgKey(),
    };
  }
  if (category === "book") {
    const res = await getOpenLibraryBooks(ranking, safePage, cleanGenre, cleanYear);
    return {
      ...res,
      items: await enrichMediaItemsWithCommunity(res.items),
      liveSource: true,
    };
  }
  const res = await getTmdbPeople(category, ranking, safePage);
  return { ...res, liveSource: hasTmdbKey() };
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
