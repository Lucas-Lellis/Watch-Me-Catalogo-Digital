import type { MediaDetail, RankingKind, UnifiedMediaItem, WatchProvider } from "@/lib/types";

const OL_BASE = "https://openlibrary.org";
const OL_COVERS = "https://covers.openlibrary.org/b/id";

export const BOOK_GENRE_MAP: Record<string, string> = {
  Ficção: "fiction",
  "Mafia & Gangster": "mafia",
  Fantasia: "fantasy",
  "Ficção Científica": "science_fiction",
  Suspense: "thriller",
  Romance: "romance",
  Biografia: "biography",
  História: "history",
  Negócios: "business",
  Autoajuda: "self_help",
  Terror: "horror",
};

interface OlSearchDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  ratings_average?: number;
  subject?: string[];
  number_of_pages_median?: number;
}

interface OlSearchResponse {
  numFound?: number;
  docs?: OlSearchDoc[];
}

async function olFetch<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "WatchMeApp/1.0 (personal media catalog)",
      },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function extractWorkId(key?: string): string {
  if (!key) return "";
  return key.replace(/^\/works\//, "").trim();
}

function coverUrl(coverId?: number | null, size: "M" | "L" = "L"): string | null {
  return coverId ? `${OL_COVERS}/${coverId}-${size}.jpg` : null;
}

function mapDocToUnified(doc: OlSearchDoc, fallbackGenre?: string): UnifiedMediaItem | null {
  const workId = extractWorkId(doc.key);
  if (!workId || !doc.title) return null;

  const rating10 =
    typeof doc.ratings_average === "number" && doc.ratings_average > 0
      ? Number(Math.min(10, doc.ratings_average * 2).toFixed(1))
      : null;

  const author = doc.author_name?.[0] || null;
  const genres: string[] = [];
  if (author) genres.push(author);
  else if (fallbackGenre) genres.push(fallbackGenre);

  return {
    mediaType: "book",
    externalId: workId,
    title: doc.title,
    subtitle: "Livro",
    posterUrl: coverUrl(doc.cover_i, "L"),
    backdropUrl: coverUrl(doc.cover_i, "L"),
    rating: rating10,
    releaseDate: doc.first_publish_year ? `${doc.first_publish_year}-01-01` : null,
    year: doc.first_publish_year ? String(doc.first_publish_year) : null,
    genres,
    overview: author ? `Autor: ${doc.author_name?.slice(0, 2).join(", ")}` : null,
    source: "openlibrary",
  };
}

export async function getOpenLibraryBooks(
  ranking: RankingKind = "top_rated",
  page = 1,
  genreName?: string,
  year?: string
): Promise<{ items: UnifiedMediaItem[]; hasMore: boolean }> {
  const subject = genreName && BOOK_GENRE_MAP[genreName] ? BOOK_GENRE_MAP[genreName] : "fiction";
  const sort = ranking === "top_rated" ? "rating" : "want_to_read";

  const url = new URL(`${OL_BASE}/search.json`);
  const queryParts: string[] = [`subject:${subject}`];
  if (year && year !== "all") {
    if (/^\d{4}$/.test(year)) {
      queryParts.push(`first_publish_year:${year}`);
    } else {
      const range = year.match(/^(\d{4})-(\d{4})$/);
      if (range) {
        queryParts.push(`first_publish_year:[${range[1]} TO ${range[2]}]`);
      } else if (year === "classic") {
        queryParts.push("first_publish_year:[1400 TO 1979]");
      }
    }
  }
  url.searchParams.set("q", queryParts.join(" "));
  url.searchParams.set("sort", sort);
  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", "24");
  url.searchParams.set(
    "fields",
    "key,title,author_name,first_publish_year,cover_i,ratings_average,subject,number_of_pages_median"
  );

  const data = await olFetch<OlSearchResponse>(url.toString());
  const docs = data?.docs ?? [];

  const withCovers = docs
    .filter((d) => Boolean(d.cover_i))
    .map((d) => mapDocToUnified(d, genreName))
    .filter((item): item is UnifiedMediaItem => item !== null)
    .slice(0, 20);

  const items =
    withCovers.length >= 6
      ? withCovers
      : docs
          .map((d) => mapDocToUnified(d, genreName))
          .filter((item): item is UnifiedMediaItem => item !== null)
          .slice(0, 20);

  return {
    items,
    hasMore: items.length > 0 && page < 15 && (data?.numFound ?? 0) > page * 20,
  };
}

export async function searchOpenLibraryBooks(query: string): Promise<UnifiedMediaItem[]> {
  const q = query.trim();
  if (!q) return [];

  const url = new URL(`${OL_BASE}/search.json`);
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "10");
  url.searchParams.set(
    "fields",
    "key,title,author_name,first_publish_year,cover_i,ratings_average,subject"
  );

  const data = await olFetch<OlSearchResponse>(url.toString());
  return (data?.docs ?? [])
    .map((d) => mapDocToUnified(d))
    .filter((item): item is UnifiedMediaItem => item !== null)
    .slice(0, 8);
}

export async function getOpenLibraryBookDetail(workId: string): Promise<MediaDetail | null> {
  const cleanId = extractWorkId(workId);
  if (!cleanId) return null;

  const [work, ratings] = await Promise.all([
    olFetch<{
      key?: string;
      title?: string;
      description?: string | { value?: string };
      covers?: number[];
      subjects?: string[];
      first_publish_date?: string;
      authors?: Array<{ author?: { key?: string } }>;
    }>(`${OL_BASE}/works/${encodeURIComponent(cleanId)}.json`),
    olFetch<{
      summary?: { average?: number; count?: number };
    }>(`${OL_BASE}/works/${encodeURIComponent(cleanId)}/ratings.json`),
  ]);

  if (!work?.title) return null;

  const authorKeys = (work.authors ?? [])
    .map((a) => a.author?.key)
    .filter((k): k is string => Boolean(k))
    .slice(0, 4);

  const authorRecords = await Promise.all(
    authorKeys.map((key) =>
      olFetch<{ name?: string; photos?: number[] }>(`${OL_BASE}${key}.json`)
    )
  );

  const authors = authorRecords
    .map((a, idx) => {
      if (!a?.name) return null;
      const photoId = a.photos?.find((id) => id > 0);
      return {
        id: authorKeys[idx] ?? `author-${idx}`,
        name: a.name,
        role: "Autoria",
        imageUrl: photoId ? `https://covers.openlibrary.org/a/id/${photoId}-M.jpg` : null,
        isPersonLink: false,
      };
    })
    .filter((a): a is NonNullable<typeof a> => a !== null);

  const rawDesc =
    typeof work.description === "string"
      ? work.description
      : work.description?.value || null;

  const firstCover = work.covers?.find((id) => id > 0) ?? null;
  const poster = coverUrl(firstCover, "L");
  const avg = ratings?.summary?.average;
  const rating10 =
    typeof avg === "number" && avg > 0
      ? Number(Math.min(10, avg * 2).toFixed(1))
      : null;

  const yearMatch = work.first_publish_date?.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  const year = yearMatch ? yearMatch[1] : null;

  const encodedQuery = encodeURIComponent(
    `${work.title} ${authors[0]?.name ?? ""}`.trim()
  );

  const watchProviders: WatchProvider[] = [
    {
      id: "amazon-br",
      name: "Amazon Brasil",
      logoUrl: null,
      type: "buy",
      url: `https://www.amazon.com.br/s?k=${encodedQuery}&i=stripbooks`,
    },
    {
      id: "kindle-br",
      name: "Kindle",
      logoUrl: null,
      type: "store",
      url: `https://www.amazon.com.br/s?k=${encodedQuery}&i=digital-text`,
    },
    {
      id: "estante-virtual",
      name: "Estante Virtual",
      logoUrl: null,
      type: "buy",
      url: `https://www.estantevirtual.com.br/busca?q=${encodedQuery}`,
    },
    {
      id: "open-library",
      name: "Open Library",
      logoUrl: null,
      type: "stream",
      url: `${OL_BASE}/works/${encodeURIComponent(cleanId)}`,
    },
  ];

  return {
    mediaType: "book",
    externalId: cleanId,
    title: work.title,
    subtitle: "Livro",
    posterUrl: poster,
    backdropUrl: poster,
    rating: rating10,
    releaseDate: work.first_publish_date || null,
    year,
    genres: (work.subjects ?? []).slice(0, 5),
    overview: rawDesc,
    castOrStudios: authors,
    watchProviders,
    source: "openlibrary",
  };
}
