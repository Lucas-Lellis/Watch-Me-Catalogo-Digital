import type { MediaDetail, RankingKind, UnifiedMediaItem, WatchProvider } from "@/lib/types";

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

// Mapeamento de pílulas PT-BR para gêneros ou tags oficiais da AniList
const ANIME_FILTER_MAP: Record<string, { genre?: string; tag?: string }> = {
  "Ação": { genre: "Action" },
  "Aventura": { genre: "Adventure" },
  "Comédia": { genre: "Comedy" },
  "Drama": { genre: "Drama" },
  "Fantasia": { genre: "Fantasy" },
  "Ficção Científica": { genre: "Sci-Fi" },
  "Terror": { genre: "Horror" },
  "Mistério": { genre: "Mystery" },
  "Romance": { genre: "Romance" },
  "Suspense": { genre: "Thriller" },
  "Esportes": { genre: "Sports" },
  "Slice of Life": { genre: "Slice of Life" },
  "Sobrenatural": { genre: "Supernatural" },
  "Shonen": { tag: "Shounen" },
  "Seinen": { tag: "Seinen" },
  "Isekai": { tag: "Isekai" },
  "Mecha": { genre: "Mecha" },
  "Psicológico": { genre: "Psychological" },
};

const ANILIST_GENRE_PT: Record<string, string> = {
  Action: "Ação",
  Adventure: "Aventura",
  Comedy: "Comédia",
  Drama: "Drama",
  Fantasy: "Fantasia",
  "Sci-Fi": "Ficção Científica",
  Horror: "Terror",
  Mystery: "Mistério",
  Romance: "Romance",
  Thriller: "Suspense",
  Sports: "Esportes",
  "Slice of Life": "Slice of Life",
  Supernatural: "Sobrenatural",
  Mecha: "Mecha",
  Psychological: "Psicológico",
  Music: "Música",
  "Mahou Shoujo": "Mahou Shoujo",
};

interface AniListDate {
  year?: number | null;
  month?: number | null;
  day?: number | null;
}

interface AniListMediaRaw {
  id: number;
  title?: {
    english?: string | null;
    romaji?: string | null;
    native?: string | null;
  };
  description?: string | null;
  averageScore?: number | null;
  episodes?: number | null;
  duration?: number | null;
  seasonYear?: number | null;
  startDate?: AniListDate | null;
  coverImage?: {
    extraLarge?: string | null;
    large?: string | null;
  } | null;
  bannerImage?: string | null;
  genres?: string[] | null;
  siteUrl?: string | null;
  studios?: {
    nodes?: Array<{ id: number; name: string }> | null;
  } | null;
  externalLinks?: Array<{
    id: number;
    site: string;
    url: string;
    type?: string | null;
    icon?: string | null;
  }> | null;
}

function stripHtml(text?: string | null): string | null {
  if (!text) return null;
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?[^>]+(>|$)/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatFuzzyDate(d?: AniListDate | null): string | null {
  if (!d?.year) return null;
  const m = String(d.month ?? 1).padStart(2, "0");
  const day = String(d.day ?? 1).padStart(2, "0");
  return `${d.year}-${m}-${day}`;
}

function mapAniListToUnified(raw: AniListMediaRaw): UnifiedMediaItem {
  const title = raw.title?.english || raw.title?.romaji || raw.title?.native || "Sem título";
  const subtitle =
    raw.title?.english && raw.title?.romaji && raw.title.english !== raw.title.romaji
      ? raw.title.romaji
      : raw.episodes
        ? `${raw.episodes} eps`
        : undefined;

  const poster = raw.coverImage?.extraLarge ?? raw.coverImage?.large ?? null;
  const backdrop = raw.bannerImage ?? poster;
  const releaseDate = formatFuzzyDate(raw.startDate);
  const year = raw.seasonYear
    ? String(raw.seasonYear)
    : raw.startDate?.year
      ? String(raw.startDate.year)
      : null;

  const genres = (raw.genres ?? [])
    .map((g) => ANILIST_GENRE_PT[g] ?? g)
    .slice(0, 4);

  return {
    mediaType: "anime",
    externalId: String(raw.id),
    title,
    subtitle,
    posterUrl: poster,
    backdropUrl: backdrop,
    rating:
      typeof raw.averageScore === "number" && Number.isFinite(raw.averageScore)
        ? Math.round(raw.averageScore) / 10
        : null,
    releaseDate,
    year,
    genres,
    overview: stripHtml(raw.description),
    source: "anilist",
  };
}

function parseFuzzyDateRange(year?: string): { start?: number; end?: number } {
  if (!year || year === "all") return {};
  if (year === "classic") return { start: 19500101, end: 19791231 };
  if (/^\d{4}-\d{4}$/.test(year)) {
    const [a, b] = year.split("-");
    return { start: Number(`${a}0101`), end: Number(`${b}1231`) };
  }
  if (/^\d{4}$/.test(year)) {
    return { start: Number(`${year}0101`), end: Number(`${year}1231`) };
  }
  return {};
}

async function queryAniList<T>(
  query: string,
  variables: Record<string, unknown>,
  revalidateSeconds = 1800
): Promise<T | null> {
  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables }),
      next: { revalidate: revalidateSeconds },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: T };
    return json.data ?? null;
  } catch (err) {
    console.error("AniList request error:", err);
    return null;
  }
}

const CATALOG_QUERY = `
  query AnimeCatalog(
    $page: Int
    $perPage: Int
    $sort: [MediaSort]
    $genre: String
    $tag: String
    $startDateGreater: FuzzyDateInt
    $startDateLesser: FuzzyDateInt
  ) {
    Page(page: $page, perPage: $perPage) {
      pageInfo {
        hasNextPage
      }
      media(
        type: ANIME
        isAdult: false
        sort: $sort
        genre: $genre
        tag: $tag
        startDate_greater: $startDateGreater
        startDate_lesser: $startDateLesser
      ) {
        id
        title { english romaji native }
        description(asHtml: false)
        averageScore
        episodes
        seasonYear
        startDate { year month day }
        coverImage { extraLarge large }
        bannerImage
        genres
      }
    }
  }
`;

export async function getJikanAnime(
  ranking: RankingKind = "top_rated",
  page = 1,
  genre?: string,
  year?: string
): Promise<{ items: UnifiedMediaItem[]; hasMore: boolean }> {
  const filter = genre ? ANIME_FILTER_MAP[genre] : undefined;
  const { start, end } = parseFuzzyDateRange(year);

  const variables: Record<string, unknown> = {
    page,
    perPage: 24,
    sort: ranking === "popular" ? ["POPULARITY_DESC"] : ["SCORE_DESC", "POPULARITY_DESC"],
  };
  if (filter?.genre) variables.genre = filter.genre;
  if (filter?.tag) variables.tag = filter.tag;
  if (start) variables.startDateGreater = start;
  if (end) variables.startDateLesser = end;

  const data = await queryAniList<{
    Page?: {
      pageInfo?: { hasNextPage?: boolean };
      media?: AniListMediaRaw[];
    };
  }>(CATALOG_QUERY, variables, 1800);

  const items = (data?.Page?.media ?? []).map(mapAniListToUnified);
  return {
    items,
    hasMore: Boolean(data?.Page?.pageInfo?.hasNextPage),
  };
}

const SEARCH_QUERY = `
  query SearchAnime($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(type: ANIME, isAdult: false, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
        id
        title { english romaji native }
        description(asHtml: false)
        averageScore
        episodes
        seasonYear
        startDate { year month day }
        coverImage { extraLarge large }
        bannerImage
        genres
      }
    }
  }
`;

export async function searchJikanAnime(query: string): Promise<UnifiedMediaItem[]> {
  const data = await queryAniList<{
    Page?: { media?: AniListMediaRaw[] };
  }>(SEARCH_QUERY, { search: query, perPage: 10 }, 900);

  return (data?.Page?.media ?? []).map(mapAniListToUnified);
}

const DETAIL_QUERY = `
  query AnimeDetail($id: Int) {
    Media(id: $id, type: ANIME) {
      id
      title { english romaji native }
      description(asHtml: false)
      averageScore
      episodes
      duration
      seasonYear
      startDate { year month day }
      coverImage { extraLarge large }
      bannerImage
      genres
      siteUrl
      studios(isMain: true) {
        nodes { id name }
      }
      externalLinks {
        id
        site
        url
        type
        icon
      }
    }
  }
`;

export async function getJikanAnimeDetail(animeId: string): Promise<MediaDetail | null> {
  if (!/^\d+$/.test(animeId)) return null;

  const data = await queryAniList<{ Media?: AniListMediaRaw | null }>(
    DETAIL_QUERY,
    { id: Number(animeId) },
    3600
  );

  const raw = data?.Media;
  if (!raw) return null;

  const base = mapAniListToUnified(raw);

  const streamingLinks = (raw.externalLinks ?? []).filter(
    (link) => link.type === "STREAMING" && link.url
  );

  const watchProviders: WatchProvider[] = streamingLinks.map((s) => ({
    id: `stream-${s.id}`,
    name: s.site,
    logoUrl: s.icon ?? null,
    type: "stream",
    url: s.url,
  }));

  if (watchProviders.length === 0) {
    watchProviders.push({
      id: "crunchyroll-search",
      name: "Buscar na Crunchyroll",
      logoUrl: null,
      type: "stream",
      url: `https://www.crunchyroll.com/search?q=${encodeURIComponent(base.title)}`,
    });
  }

  if (raw.siteUrl) {
    watchProviders.push({
      id: "anilist-page",
      name: "AniList",
      logoUrl: null,
      type: "store",
      url: raw.siteUrl,
    });
  }

  return {
    ...base,
    runtimeMinutes: raw.duration ?? null,
    seasonsCount: raw.episodes ?? null,
    tagline: raw.title?.native ?? null,
    castOrStudios: (raw.studios?.nodes ?? []).map((st) => ({
      id: String(st.id),
      name: st.name,
      role: "Estúdio",
      imageUrl: null,
    })),
    watchProviders,
  };
}
