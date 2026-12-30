import type {
  MediaDetail,
  RankingKind,
  UnifiedMediaItem,
  WatchProvider,
} from "@/lib/types";
import { CURATED_GAMES } from "@/lib/server/demo-catalog";

const RAWG_BASE = "https://api.rawg.io/api";

function optimizeRawgCardImage(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.includes("/media/resize/") || url.includes("/media/crop/")) return url;
  return url
    .replace("https://media.rawg.io/media/games/", "https://media.rawg.io/media/resize/640/-/games/")
    .replace("https://media.rawg.io/media/screenshots/", "https://media.rawg.io/media/resize/640/-/screenshots/");
}

export function hasRawgKey(): boolean {
  return Boolean(process.env.RAWG_API_KEY?.trim());
}

async function rawgFetch<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const apiKey = process.env.RAWG_API_KEY?.trim();
  if (!apiKey) return null;

  const url = new URL(`${RAWG_BASE}${path}`);
  url.searchParams.set("key", apiKey);
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const RAWG_GENRE_MAP: Record<string, string> = {
  Ação: "action",
  Arcade: "arcade",
  Aventura: "adventure",
  Cartas: "card",
  Casual: "casual",
  Corrida: "racing",
  Esportes: "sports",
  Estratégia: "strategy",
  Família: "family",
  Indie: "indie",
  Luta: "fighting",
  "MMO / Multiplayer": "massively-multiplayer",
  Plataforma: "platformer",
  Puzzle: "puzzle",
  RPG: "role-playing-games-rpg",
  Simulação: "simulation",
  Tabuleiro: "board-games",
  "Tiro (FPS/TPS)": "shooter",
  Tiro: "shooter",
};

const RAWG_TAG_MAP: Record<string, string> = {
  "Co-op": "co-op",
  Cyberpunk: "cyberpunk",
  "Furtividade (Stealth)": "stealth",
  "Hack and Slash": "hack-and-slash",
  "Mafia & Gangster": "crime",
  Metroidvania: "metroidvania",
  "Mundo Aberto": "open-world",
  Roguelike: "roguelike",
  Sobrevivência: "survival",
  Soulslike: "souls-like",
  "Terror / Horror": "horror",
  Zumbis: "zombies",
};

function buildRawgDates(year?: string): string | undefined {
  if (!year || year === "all") return undefined;
  if (/^\d{4}$/.test(year)) return `${year}-01-01,${year}-12-31`;
  const range = year.match(/^(\d{4})-(\d{4})$/);
  if (range) return `${range[1]}-01-01,${range[2]}-12-31`;
  if (year === "classic") return "1970-01-01,1979-12-31";
  return undefined;
}

export async function getRawgGames(
  kind: RankingKind,
  page = 1,
  genreName?: string,
  year?: string
): Promise<{ items: UnifiedMediaItem[]; hasMore: boolean }> {
  const ordering = kind === "top_rated" ? "-metacritic" : "-added";
  const params: Record<string, string> = {
    ordering,
    page: String(page),
    page_size: "20",
  };
  if (genreName && RAWG_TAG_MAP[genreName]) {
    params.tags = RAWG_TAG_MAP[genreName];
  } else if (genreName && RAWG_GENRE_MAP[genreName]) {
    params.genres = RAWG_GENRE_MAP[genreName];
  }
  const dates = buildRawgDates(year);
  if (dates) {
    params.dates = dates;
  }

  const data = await rawgFetch<{
    next?: string | null;
    results?: Array<{
      id: number;
      name: string;
      background_image: string | null;
      rating?: number;
      metacritic?: number | null;
      released?: string | null;
      genres?: Array<{ name: string }>;
      stores?: Array<{ store: { name: string } }>;
    }>;
  }>("/games", params);

  if (!data?.results?.length) {
    return {
      items: page === 1 && !genreName && !dates ? CURATED_GAMES : [],
      hasMore: false,
    };
  }

  return {
    items: data.results.map((g) => ({
      mediaType: "game",
      externalId: String(g.id),
      title: g.name,
      posterUrl: optimizeRawgCardImage(g.background_image),
      backdropUrl: g.background_image,
      rating: g.metacritic
        ? Number((g.metacritic / 10).toFixed(1))
        : g.rating
          ? Number((g.rating * 2).toFixed(1))
          : null,
      releaseDate: g.released || null,
      year: g.released ? g.released.slice(0, 4) : null,
      genres: (g.genres ?? []).map((x) => x.name).slice(0, 3),
      overview: null,
      providers: (g.stores ?? []).map((s) => s.store.name).slice(0, 3),
      source: "rawg",
    })),
    hasMore: Boolean(data.next) && page < 20,
  };
}

export async function getRawgGameDetail(id: string): Promise<MediaDetail | null> {
  const data = await rawgFetch<{
    id: number;
    name: string;
    background_image?: string | null;
    description_raw?: string;
    rating?: number;
    metacritic?: number | null;
    released?: string | null;
    genres?: Array<{ name: string }>;
    developers?: Array<{ id: number; name: string }>;
    publishers?: Array<{ id: number; name: string }>;
    platforms?: Array<{ platform: { name: string } }>;
    stores?: Array<{ url?: string; store: { id: number; name: string; domain?: string } }>;
  }>(`/games/${id}`);

  if (!data) {
    return CURATED_GAMES.find((g) => g.externalId === id) ?? null;
  }

  const watchProviders: WatchProvider[] = (data.stores ?? []).map((s) => ({
    id: String(s.store.id),
    name: s.store.name,
    logoUrl: null,
    type: "store",
    url: s.url || (s.store.domain ? `https://${s.store.domain}` : undefined),
  }));

  const studios = [
    ...(data.developers ?? []).map((d) => ({
      id: `dev-${d.id}`,
      name: d.name,
      role: "Desenvolvedora",
      imageUrl: null,
    })),
    ...(data.publishers ?? []).map((p) => ({
      id: `pub-${p.id}`,
      name: p.name,
      role: "Publicadora",
      imageUrl: null,
    })),
  ];

  return {
    mediaType: "game",
    externalId: String(data.id),
    title: data.name,
    posterUrl: data.background_image || null,
    backdropUrl: data.background_image || null,
    rating: data.metacritic
      ? Number((data.metacritic / 10).toFixed(1))
      : data.rating
        ? Number((data.rating * 2).toFixed(1))
        : null,
    metacritic: data.metacritic ?? null,
    releaseDate: data.released || null,
    year: data.released ? data.released.slice(0, 4) : null,
    genres: (data.genres ?? []).map((g) => g.name),
    overview: data.description_raw || null,
    platforms: (data.platforms ?? []).map((p) => p.platform.name),
    castOrStudios: studios,
    watchProviders,
    source: "rawg",
  };
}

export async function searchRawgGames(query: string): Promise<UnifiedMediaItem[]> {
  const q = query.trim();
  if (!q) return [];

  const data = await rawgFetch<{
    results?: Array<{
      id: number;
      name: string;
      background_image: string | null;
      rating?: number;
      metacritic?: number | null;
      released?: string | null;
      genres?: Array<{ name: string }>;
    }>;
  }>("/games", { search: q, page_size: "8" });

  if (!data?.results) {
    const norm = q.toLowerCase();
    return CURATED_GAMES.filter((g) => g.title.toLowerCase().includes(norm));
  }

  return data.results.map((g) => ({
    mediaType: "game",
    externalId: String(g.id),
    title: g.name,
    posterUrl: g.background_image,
    rating: g.metacritic
      ? Number((g.metacritic / 10).toFixed(1))
      : g.rating
        ? Number((g.rating * 2).toFixed(1))
        : null,
    releaseDate: g.released || null,
    year: g.released ? g.released.slice(0, 4) : null,
    genres: (g.genres ?? []).map((x) => x.name).slice(0, 3),
    overview: null,
    source: "rawg",
  }));
}
