import type {
  MediaDetail,
  PersonDetail,
  RankingKind,
  UnifiedMediaItem,
  WatchProvider,
} from "@/lib/types";
import {
  CURATED_MOVIES,
  CURATED_PEOPLE,
  CURATED_TV,
  curatedPersonToUnified,
} from "@/lib/server/demo-catalog";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMG = "https://image.tmdb.org/t/p";

const MOVIE_GENRES: Record<number, string> = {
  28: "Ação",
  12: "Aventura",
  16: "Animação",
  35: "Comédia",
  80: "Crime",
  99: "Documentário",
  18: "Drama",
  10751: "Família",
  14: "Fantasia",
  36: "História",
  27: "Terror",
  10402: "Música",
  9648: "Mistério",
  10749: "Romance",
  878: "Ficção Científica",
  53: "Thriller",
  10752: "Guerra",
};

const TV_GENRES: Record<number, string> = {
  10759: "Ação & Aventura",
  16: "Animação",
  35: "Comédia",
  80: "Crime",
  99: "Documentário",
  18: "Drama",
  10751: "Família",
  9648: "Mistério",
  10765: "Sci-Fi & Fantasia",
};

export function hasTmdbKey(): boolean {
  return Boolean(process.env.TMDB_API_KEY?.trim());
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) return null;

  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("language", "pt-BR");
  const isBearer = apiKey.length > 45;
  if (!isBearer) {
    url.searchParams.set("api_key", apiKey);
  }
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }

  try {
    const res = await fetch(url.toString(), {
      headers: isBearer ? { Authorization: `Bearer ${apiKey}` } : undefined,
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function img(path?: string | null, size = "w500"): string | null {
  return path ? `${TMDB_IMG}/${size}${path}` : null;
}

function mapGenres(ids: number[] | undefined, dict: Record<number, string>): string[] {
  if (!ids) return [];
  return ids.map((id) => dict[id]).filter(Boolean).slice(0, 3);
}

function parseYearBounds(year?: string): { gte?: string; lte?: string; exact?: string } | null {
  if (!year || year === "all") return null;
  if (/^\d{4}$/.test(year)) {
    return { exact: year, gte: `${year}-01-01`, lte: `${year}-12-31` };
  }
  const rangeMatch = year.match(/^(\d{4})-(\d{4})$/);
  if (rangeMatch) {
    return { gte: `${rangeMatch[1]}-01-01`, lte: `${rangeMatch[2]}-12-31` };
  }
  if (year === "classic") {
    return { lte: "1979-12-31" };
  }
  return null;
}

const MAFIA_KEYWORDS = "10391|3149|10291"; // mafia | gangster | organized crime

const MOVIE_FILTER_MAP: Record<string, { genres?: string; keywords?: string; minVotes?: string }> = {
  "Mafia & Gangster": { keywords: MAFIA_KEYWORDS, minVotes: "100" },
  "Ação & Aventura": { genres: "28|12" },
  "Mistério & Thriller": { genres: "9648|53" },
  "Comédia": { genres: "35" },
  "Terror": { genres: "27" },
  "Esporte & Fitness": { keywords: "6075|180547", minVotes: "80" },
  "Animação": { genres: "16" },
  "Drama & Romance": { genres: "18|10749" },
  "Família": { genres: "10751" },
  "Música & Musical": { genres: "10402" },
  "Documentário": { genres: "99", minVotes: "80" },
  "Guerra & Militar": { genres: "10752" },
  "Fantasia": { genres: "14" },
  "Ficção Científica": { genres: "878" },
  "Crime": { genres: "80" },
  "História": { genres: "36" },
  "Reality TV": { genres: "99", minVotes: "50" },
};

const TV_FILTER_MAP: Record<string, { genres?: string; keywords?: string; minVotes?: string }> = {
  "Mafia & Gangster": { keywords: MAFIA_KEYWORDS, minVotes: "40" },
  "Ação & Aventura": { genres: "10759" },
  "Mistério & Thriller": { genres: "9648" },
  "Comédia": { genres: "35" },
  "Terror": { genres: "9648|10765", keywords: "9715|6152|12339", minVotes: "40" },
  "Esporte & Fitness": { keywords: "6075", minVotes: "30" },
  "Animação": { genres: "16" },
  "Drama & Romance": { genres: "18" },
  "Família": { genres: "10751" },
  "Música & Musical": { keywords: "4344|6027", minVotes: "30" },
  "Documentário": { genres: "99", minVotes: "50" },
  "Guerra & Militar": { genres: "10768", minVotes: "50" },
  "Fantasia": { genres: "10765" },
  "Ficção Científica": { genres: "10765" },
  "Crime": { genres: "80" },
  "História": { genres: "10768|99", minVotes: "50" },
  "Reality TV": { genres: "10764", minVotes: "30" },
};

export async function getTmdbMovies(
  kind: RankingKind,
  page = 1,
  genreName?: string,
  year?: string
): Promise<{ items: UnifiedMediaItem[]; hasMore: boolean }> {
  const filterSpec = genreName ? MOVIE_FILTER_MAP[genreName] : undefined;
  const fallbackGenreEntry =
    genreName && !filterSpec
      ? Object.entries(MOVIE_GENRES).find(([, name]) => name === genreName)
      : undefined;
  const yearBounds = parseYearBounds(year);
  const useDiscover = Boolean(filterSpec || fallbackGenreEntry || yearBounds);

  const endpoint = useDiscover
    ? "/discover/movie"
    : kind === "top_rated"
      ? "/movie/top_rated"
      : "/trending/movie/week";

  const params: Record<string, string> = { page: String(page) };
  if (useDiscover) {
    if (filterSpec?.genres) params.with_genres = filterSpec.genres;
    else if (fallbackGenreEntry) params.with_genres = fallbackGenreEntry[0];
    if (filterSpec?.keywords) params.with_keywords = filterSpec.keywords;
    if (yearBounds?.exact) {
      params.primary_release_year = yearBounds.exact;
    } else {
      if (yearBounds?.gte) params["primary_release_date.gte"] = yearBounds.gte;
      if (yearBounds?.lte) params["primary_release_date.lte"] = yearBounds.lte;
    }
    params.sort_by = kind === "top_rated" ? "vote_average.desc" : "popularity.desc";
    const isRecentYear = yearBounds?.exact && Number(yearBounds.exact) >= 2025;
    params["vote_count.gte"] = isRecentYear ? "40" : filterSpec?.minVotes ?? "200";
  }

  const data = await tmdbFetch<{
    page?: number;
    total_pages?: number;
    results?: Array<{
      id: number;
      title: string;
      poster_path: string | null;
      backdrop_path: string | null;
      vote_average: number;
      release_date?: string;
      genre_ids?: number[];
      overview?: string;
    }>;
  }>(endpoint, params);

  if (!data?.results?.length) {
    const fallback = genreName
      ? CURATED_MOVIES.filter((m) => m.genres.includes(genreName))
      : CURATED_MOVIES;
    return { items: page === 1 ? fallback : [], hasMore: false };
  }

  return {
    items: data.results.map((m) => ({
      mediaType: "movie",
      externalId: String(m.id),
      title: m.title,
      posterUrl: img(m.poster_path),
      backdropUrl: img(m.backdrop_path, "w1280"),
      rating: m.vote_average ? Number(m.vote_average.toFixed(1)) : null,
      releaseDate: m.release_date || null,
      year: m.release_date ? m.release_date.slice(0, 4) : null,
      genres: mapGenres(m.genre_ids, MOVIE_GENRES),
      overview: m.overview || null,
      source: "tmdb",
    })),
    hasMore: (data.page ?? page) < Math.min(data.total_pages ?? 1, 20),
  };
}

export async function getTmdbTv(
  kind: RankingKind,
  page = 1,
  genreName?: string,
  year?: string
): Promise<{ items: UnifiedMediaItem[]; hasMore: boolean }> {
  const filterSpec = genreName ? TV_FILTER_MAP[genreName] : undefined;
  const fallbackGenreEntry =
    genreName && !filterSpec
      ? Object.entries(TV_GENRES).find(([, name]) => name === genreName)
      : undefined;
  const yearBounds = parseYearBounds(year);
  const useDiscover = Boolean(filterSpec || fallbackGenreEntry || yearBounds);

  const endpoint = useDiscover
    ? "/discover/tv"
    : kind === "top_rated"
      ? "/tv/top_rated"
      : "/trending/tv/week";

  const params: Record<string, string> = { page: String(page) };
  if (useDiscover) {
    if (filterSpec?.genres) params.with_genres = filterSpec.genres;
    else if (fallbackGenreEntry) params.with_genres = fallbackGenreEntry[0];
    if (filterSpec?.keywords) params.with_keywords = filterSpec.keywords;
    if (yearBounds?.exact) {
      params.first_air_date_year = yearBounds.exact;
    } else {
      if (yearBounds?.gte) params["first_air_date.gte"] = yearBounds.gte;
      if (yearBounds?.lte) params["first_air_date.lte"] = yearBounds.lte;
    }
    params.sort_by = kind === "top_rated" ? "vote_average.desc" : "popularity.desc";
    const isRecentYear = yearBounds?.exact && Number(yearBounds.exact) >= 2025;
    params["vote_count.gte"] = isRecentYear ? "30" : filterSpec?.minVotes ?? "120";
  }

  const data = await tmdbFetch<{
    page?: number;
    total_pages?: number;
    results?: Array<{
      id: number;
      name: string;
      poster_path: string | null;
      backdrop_path: string | null;
      vote_average: number;
      first_air_date?: string;
      genre_ids?: number[];
      overview?: string;
    }>;
  }>(endpoint, params);

  if (!data?.results?.length) {
    const fallback = genreName
      ? CURATED_TV.filter((s) => s.genres.includes(genreName))
      : CURATED_TV;
    return { items: page === 1 ? fallback : [], hasMore: false };
  }

  return {
    items: data.results.map((s) => ({
      mediaType: "tv",
      externalId: String(s.id),
      title: s.name,
      posterUrl: img(s.poster_path),
      backdropUrl: img(s.backdrop_path, "w1280"),
      rating: s.vote_average ? Number(s.vote_average.toFixed(1)) : null,
      releaseDate: s.first_air_date || null,
      year: s.first_air_date ? s.first_air_date.slice(0, 4) : null,
      genres: mapGenres(s.genre_ids, TV_GENRES),
      overview: s.overview || null,
      source: "tmdb",
    })),
    hasMore: (data.page ?? page) < Math.min(data.total_pages ?? 1, 20),
  };
}

export async function getTmdbPeople(
  department: "actor" | "director",
  ranking: RankingKind = "top_rated",
  page = 1
): Promise<{ items: UnifiedMediaItem[]; hasMore: boolean }> {
  if (department === "director") {
    const endpoint =
      ranking === "top_rated" ? "/movie/top_rated" : "/trending/movie/week";
    const moviesData = await tmdbFetch<{
      page?: number;
      total_pages?: number;
      results?: Array<{
        id: number;
        title: string;
        vote_average?: number;
      }>;
    }>(endpoint, { page: String(page) });

    if (!moviesData?.results?.length) {
      return {
        items:
          page === 1
            ? CURATED_PEOPLE.filter(
                (p) => p.knownForDepartment === "Direção"
              ).map(curatedPersonToUnified)
            : [],
        hasMore: false,
      };
    }

    const creditsList = await Promise.all(
      moviesData.results.slice(0, 16).map(async (movie) => {
        const credits = await tmdbFetch<{
          crew?: Array<{
            id: number;
            name: string;
            job?: string;
            profile_path?: string | null;
          }>;
        }>(`/movie/${movie.id}/credits`);
        return { movie, crew: credits?.crew ?? [] };
      })
    );

    const seen = new Map<number, UnifiedMediaItem>();
    for (const { movie, crew } of creditsList) {
      const directors = crew.filter((c) => c.job === "Director");
      for (const d of directors) {
        if (seen.has(d.id)) continue;
        seen.set(d.id, {
          mediaType: "person",
          externalId: String(d.id),
          title: d.name,
          subtitle: "Direção",
          posterUrl: img(d.profile_path),
          rating: movie.vote_average
            ? Number(movie.vote_average.toFixed(1))
            : null,
          releaseDate: null,
          year: null,
          genres: [movie.title],
          overview: movie.title,
          knownForDepartment: "Direção",
          source: "tmdb",
        });
      }
    }

    const items = Array.from(seen.values()).sort(
      (a, b) => Number(Boolean(b.posterUrl)) - Number(Boolean(a.posterUrl))
    );

    return {
      items,
      hasMore: (moviesData.page ?? page) < Math.min(moviesData.total_pages ?? 1, 20),
    };
  }

  const endpoint =
    ranking === "popular" ? "/trending/person/week" : "/person/popular";
  const data = await tmdbFetch<{
    page?: number;
    total_pages?: number;
    results?: Array<{
      id: number;
      name: string;
      profile_path: string | null;
      known_for_department?: string;
      known_for?: Array<{
        title?: string;
        name?: string;
        vote_average?: number;
      }>;
    }>;
  }>(endpoint, { page: String(page) });

  if (!data?.results?.length) {
    return {
      items:
        page === 1
          ? CURATED_PEOPLE.filter(
              (p) => p.knownForDepartment === "Atuação"
            ).map(curatedPersonToUnified)
          : [],
      hasMore: false,
    };
  }

  const actors = data.results.filter(
    (p) => p.known_for_department === "Acting" && Boolean(p.profile_path)
  );
  const list =
    actors.length > 0
      ? actors
      : data.results.filter((p) => p.known_for_department === "Acting");

  return {
    items: list.map((p) => {
      const knownTitles = (p.known_for ?? [])
        .map((k) => k.title || k.name)
        .filter((t): t is string => Boolean(t));
      const ratings = (p.known_for ?? [])
        .map((k) => k.vote_average)
        .filter((v): v is number => typeof v === "number" && v > 0);
      const topRating =
        ratings.length > 0 ? Number(Math.max(...ratings).toFixed(1)) : null;

      return {
        mediaType: "person",
        externalId: String(p.id),
        title: p.name,
        subtitle: "Atuação",
        posterUrl: img(p.profile_path),
        rating: topRating,
        releaseDate: null,
        year: null,
        genres: [knownTitles[0] || "Atuação"],
        overview: knownTitles.join(" · ") || null,
        knownForDepartment: "Atuação",
        source: "tmdb",
      };
    }),
    hasMore: (data.page ?? page) < Math.min(data.total_pages ?? 1, 20),
  };
}

export async function getTmdbMediaDetail(
  type: "movie" | "tv",
  id: string
): Promise<MediaDetail | null> {
  const data = await tmdbFetch<{
    id: number;
    title?: string;
    name?: string;
    tagline?: string;
    poster_path?: string | null;
    backdrop_path?: string | null;
    vote_average?: number;
    release_date?: string;
    first_air_date?: string;
    runtime?: number;
    number_of_seasons?: number;
    genres?: Array<{ id: number; name: string }>;
    overview?: string;
    credits?: {
      cast?: Array<{ id: number; name: string; character?: string; profile_path?: string | null }>;
      crew?: Array<{ id: number; name: string; job?: string; profile_path?: string | null }>;
    };
    "watch/providers"?: {
      results?: {
        BR?: {
          flatrate?: Array<{ provider_id: number; provider_name: string; logo_path?: string | null }>;
          rent?: Array<{ provider_id: number; provider_name: string; logo_path?: string | null }>;
          buy?: Array<{ provider_id: number; provider_name: string; logo_path?: string | null }>;
        };
      };
    };
  }>(`/${type}/${id}`, { append_to_response: "credits,watch/providers" });

  if (!data) {
    const pool = type === "movie" ? CURATED_MOVIES : CURATED_TV;
    return pool.find((item) => item.externalId === id) ?? null;
  }

  const br = data["watch/providers"]?.results?.BR;
  const providers: WatchProvider[] = [];
  const seen = new Set<string>();
  const addProviders = (
    arr: Array<{ provider_id: number; provider_name: string; logo_path?: string | null }> | undefined,
    pType: WatchProvider["type"]
  ) => {
    for (const p of arr ?? []) {
      const key = `${p.provider_id}-${pType}`;
      if (seen.has(key)) continue;
      seen.add(key);
      providers.push({
        id: String(p.provider_id),
        name: p.provider_name,
        logoUrl: img(p.logo_path, "w92"),
        type: pType,
      });
    }
  };
  addProviders(br?.flatrate, "stream");
  addProviders(br?.rent, "rent");
  addProviders(br?.buy, "buy");

  const directors =
    data.credits?.crew
      ?.filter((c) => c.job === "Director")
      .slice(0, 2)
      .map((c) => ({
        id: String(c.id),
        name: c.name,
        role: "Direção",
        imageUrl: img(c.profile_path, "w185"),
        isPersonLink: true,
      })) ?? [];

  const cast =
    data.credits?.cast?.slice(0, 8).map((c) => ({
      id: String(c.id),
      name: c.name,
      role: c.character || "Elenco",
      imageUrl: img(c.profile_path, "w185"),
      isPersonLink: true,
    })) ?? [];

  const releaseDate = data.release_date || data.first_air_date || null;

  return {
    mediaType: type,
    externalId: String(data.id),
    title: data.title || data.name || "Sem título",
    tagline: data.tagline || null,
    posterUrl: img(data.poster_path),
    backdropUrl: img(data.backdrop_path, "w1280"),
    rating: data.vote_average ? Number(data.vote_average.toFixed(1)) : null,
    releaseDate,
    year: releaseDate ? releaseDate.slice(0, 4) : null,
    genres: (data.genres ?? []).map((g) => g.name),
    overview: data.overview || null,
    runtimeMinutes: data.runtime ?? null,
    seasonsCount: data.number_of_seasons ?? null,
    castOrStudios: [...directors, ...cast],
    watchProviders: providers,
    source: "tmdb",
  };
}

export async function getTmdbPersonDetail(id: string): Promise<PersonDetail | null> {
  const data = await tmdbFetch<{
    id: number;
    name: string;
    profile_path?: string | null;
    known_for_department?: string;
    biography?: string;
    birthday?: string | null;
    place_of_birth?: string | null;
    combined_credits?: {
      cast?: Array<{
        id: number;
        media_type: "movie" | "tv";
        title?: string;
        name?: string;
        poster_path?: string | null;
        vote_average?: number;
        vote_count?: number;
        release_date?: string;
        first_air_date?: string;
        overview?: string;
      }>;
      crew?: Array<{
        id: number;
        media_type: "movie" | "tv";
        job?: string;
        title?: string;
        name?: string;
        poster_path?: string | null;
        vote_average?: number;
        vote_count?: number;
        release_date?: string;
        first_air_date?: string;
        overview?: string;
      }>;
    };
  }>(`/person/${id}`, { append_to_response: "combined_credits" });

  if (!data) {
    return CURATED_PEOPLE.find((p) => p.externalId === id) ?? null;
  }

  const isDirector = data.known_for_department === "Directing";
  const rawCredits = isDirector
    ? (data.combined_credits?.crew ?? []).filter((c) => c.job === "Director")
    : (data.combined_credits?.cast ?? []);

  const dedup = new Map<string, UnifiedMediaItem>();
  for (const c of rawCredits) {
    if (c.media_type !== "movie" && c.media_type !== "tv") continue;
    const key = `${c.media_type}:${c.id}`;
    if (dedup.has(key)) continue;
    const rd = c.release_date || c.first_air_date || null;
    dedup.set(key, {
      mediaType: c.media_type,
      externalId: String(c.id),
      title: c.title || c.name || "Sem título",
      posterUrl: img(c.poster_path),
      rating: c.vote_average ? Number(c.vote_average.toFixed(1)) : null,
      releaseDate: rd,
      year: rd ? rd.slice(0, 4) : null,
      genres: [],
      overview: c.overview || null,
      source: "tmdb",
    });
  }

  const credits = Array.from(dedup.values())
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 18);

  return {
    externalId: String(data.id),
    name: data.name,
    profileUrl: img(data.profile_path),
    knownForDepartment: isDirector ? "Direção" : "Atuação",
    biography: data.biography || null,
    birthday: data.birthday || null,
    placeOfBirth: data.place_of_birth || null,
    credits,
    source: "tmdb",
  };
}

export async function searchTmdbMulti(query: string): Promise<{
  movies: UnifiedMediaItem[];
  tv: UnifiedMediaItem[];
  people: UnifiedMediaItem[];
}> {
  const q = query.trim();
  if (!q) return { movies: [], tv: [], people: [] };

  const data = await tmdbFetch<{
    results?: Array<{
      id: number;
      media_type: string;
      title?: string;
      name?: string;
      poster_path?: string | null;
      profile_path?: string | null;
      vote_average?: number;
      vote_count?: number;
      popularity?: number;
      release_date?: string;
      first_air_date?: string;
      known_for_department?: string;
      overview?: string;
    }>;
  }>("/search/multi", { query: q, include_adult: "false" });

  if (!data?.results) {
    const norm = q.toLowerCase();
    return {
      movies: CURATED_MOVIES.filter((m) => m.title.toLowerCase().includes(norm)),
      tv: CURATED_TV.filter((s) => s.title.toLowerCase().includes(norm)),
      people: CURATED_PEOPLE.filter((p) => p.name.toLowerCase().includes(norm)).map(
        curatedPersonToUnified
      ),
    };
  }

  const currentYear = new Date().getFullYear();
  type ScoredItem = {
    item: UnifiedMediaItem;
    voteCount: number;
    popularity: number;
    exactMatch: boolean;
  };

  const normQuery = q.toLowerCase();
  const rawMovies: ScoredItem[] = [];
  const rawTv: ScoredItem[] = [];
  const people: UnifiedMediaItem[] = [];
  const seenIds = new Set<string>();

  for (const r of data.results) {
    const dedupKey = `${r.media_type}:${r.id}`;
    if (seenIds.has(dedupKey)) continue;
    seenIds.add(dedupKey);

    if (r.media_type === "movie") {
      const title = r.title || "Sem título";
      rawMovies.push({
        item: {
          mediaType: "movie",
          externalId: String(r.id),
          title,
          posterUrl: img(r.poster_path),
          rating: r.vote_average ? Number(r.vote_average.toFixed(1)) : null,
          releaseDate: r.release_date || null,
          year: r.release_date ? r.release_date.slice(0, 4) : null,
          genres: [],
          overview: r.overview || null,
          source: "tmdb",
        },
        voteCount: r.vote_count ?? 0,
        popularity: r.popularity ?? 0,
        exactMatch: title.toLowerCase() === normQuery,
      });
    } else if (r.media_type === "tv") {
      const title = r.name || "Sem título";
      rawTv.push({
        item: {
          mediaType: "tv",
          externalId: String(r.id),
          title,
          posterUrl: img(r.poster_path),
          rating: r.vote_average ? Number(r.vote_average.toFixed(1)) : null,
          releaseDate: r.first_air_date || null,
          year: r.first_air_date ? r.first_air_date.slice(0, 4) : null,
          genres: [],
          overview: r.overview || null,
          source: "tmdb",
        },
        voteCount: r.vote_count ?? 0,
        popularity: r.popularity ?? 0,
        exactMatch: title.toLowerCase() === normQuery,
      });
    } else if (r.media_type === "person") {
      people.push({
        mediaType: "person",
        externalId: String(r.id),
        title: r.name || "Sem nome",
        subtitle: r.known_for_department === "Directing" ? "Direção" : "Atuação",
        posterUrl: img(r.profile_path),
        rating: null,
        releaseDate: null,
        year: null,
        genres: [r.known_for_department === "Directing" ? "Direção" : "Atuação"],
        overview: null,
        knownForDepartment: r.known_for_department === "Directing" ? "Direção" : "Atuação",
        source: "tmdb",
      });
    }
  }

  function cleanAndRank(list: ScoredItem[]): UnifiedMediaItem[] {
    const hasMainstream = list.some((x) => x.voteCount >= 50);
    const filtered = hasMainstream
      ? list.filter((x) => {
          const yr = x.item.year ? Number(x.item.year) : 0;
          const isUpcomingOrNew = yr >= currentYear;
          return x.voteCount >= 20 || isUpcomingOrNew;
        })
      : list;

    const finalList = filtered.length > 0 ? filtered : list;
    return finalList
      .sort((a, b) => {
        if (a.exactMatch !== b.exactMatch) return a.exactMatch ? -1 : 1;
        if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
        return b.popularity - a.popularity;
      })
      .map((x) => x.item)
      .slice(0, 8);
  }

  return {
    movies: cleanAndRank(rawMovies),
    tv: cleanAndRank(rawTv),
    people: people.slice(0, 8),
  };
}
