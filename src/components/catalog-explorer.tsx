"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clapperboard,
  Dices,
  EyeOff,
  Film,
  Flame,
  Gamepad2,
  Heart,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  Tv,
  Users,
  X,
} from "lucide-react";
import { getUserLogKey, useApp } from "@/components/app-providers";
import { MediaCard } from "@/components/media-card";
import { getMediaTypeLabel, type CatalogCategory, type RankingKind, type UnifiedMediaItem } from "@/lib/types";

const CATEGORIES: Array<{ id: CatalogCategory; label: string; icon: typeof Film }> = [
  { id: "movie", label: "Filmes", icon: Film },
  { id: "tv", label: "Séries", icon: Tv },
  { id: "game", label: "Jogos", icon: Gamepad2 },
  { id: "book", label: "Livros", icon: BookOpen },
  { id: "actor", label: "Atores", icon: Users },
  { id: "director", label: "Diretores", icon: Clapperboard },
];

const GAME_GENRE_PILLS = [
  "Todos",
  "Mafia & Gangster",
  "Ação",
  "RPG",
  "Aventura",
  "Tiro",
  "Estratégia",
  "Indie",
  "Corrida",
  "Esportes",
  "Luta",
  "Puzzle",
];

const BOOK_GENRE_PILLS = [
  "Todos",
  "Mafia & Gangster",
  "Ficção",
  "Fantasia",
  "Ficção Científica",
  "Suspense",
  "Romance",
  "Biografia",
  "História",
  "Negócios",
  "Autoajuda",
  "Terror",
];

const YEAR_OPTIONS = [
  { value: "all", label: "Todos os anos" },
  { value: "2026", label: "2026" },
  { value: "2025", label: "2025" },
  { value: "2024", label: "2024" },
  { value: "2023", label: "2023" },
  { value: "2022", label: "2022" },
  { value: "2021", label: "2021" },
  { value: "2020", label: "2020" },
  { value: "2010-2019", label: "Anos 2010" },
  { value: "2000-2009", label: "Anos 2000" },
  { value: "1990-1999", label: "Anos 90" },
  { value: "1980-1989", label: "Anos 80" },
  { value: "classic", label: "Clássicos (<1980)" },
] as const;

const MOVIE_GENRE_PILLS = [
  "Todos",
  "Mafia & Gangster",
  "Ação & Aventura",
  "Mistério & Thriller",
  "Comédia",
  "Terror",
  "Esporte & Fitness",
  "Animação",
  "Drama & Romance",
  "Família",
  "Música & Musical",
  "Documentário",
  "Guerra & Militar",
  "Fantasia",
  "Ficção Científica",
  "Crime",
  "História",
  "Reality TV",
];

const TV_GENRE_PILLS = MOVIE_GENRE_PILLS;

interface SearchResults {
  movies: UnifiedMediaItem[];
  tv: UnifiedMediaItem[];
  games: UnifiedMediaItem[];
  books: UnifiedMediaItem[];
  people: UnifiedMediaItem[];
  total: number;
}

const SEARCH_SECTIONS: Array<{
  key: keyof Omit<SearchResults, "total">;
  label: string;
  icon: typeof Film;
}> = [
  { key: "movies", label: "Filmes", icon: Film },
  { key: "tv", label: "Séries", icon: Tv },
  { key: "games", label: "Jogos", icon: Gamepad2 },
  { key: "books", label: "Livros", icon: BookOpen },
  { key: "people", label: "Pessoas", icon: Users },
];

interface CatalogExplorerProps {
  initialItems: UnifiedMediaItem[];
  initialHasMore: boolean;
  initialLiveSource: boolean;
}

export function CatalogExplorer({
  initialItems,
  initialHasMore,
  initialLiveSource,
}: CatalogExplorerProps) {
  const { user, userLogs, toast } = useApp();
  const [category, setCategory] = useState<CatalogCategory>("movie");
  const [ranking, setRanking] = useState<RankingKind>("top_rated");
  const [genreFilter, setGenreFilter] = useState<string>("Todos");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "hide_completed" | "backlog" | "favorites"
  >("all");
  const [roulettePick, setRoulettePick] = useState<{
    mediaType: string;
    externalId: string;
    title: string;
    posterUrl: string | null;
    rating: number | null;
    sourceLabel: string;
  } | null>(null);
  const [items, setItems] = useState<UnifiedMediaItem[]>(initialItems);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [liveSource, setLiveSource] = useState(initialLiveSource);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [activeSearchQuery, setActiveSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [openMenu, setOpenMenu] = useState<"year" | "genre" | null>(null);
  const filterBarRef = useRef<HTMLDivElement | null>(null);
  const isFirstRender = useRef(true);
  const cacheRef = useRef<
    Map<
      string,
      { items: UnifiedMediaItem[]; hasMore: boolean; liveSource: boolean }
    >
  >(
    new Map([
      [
        "movie|top_rated|Todos|all",
        {
          items: initialItems,
          hasMore: initialHasMore,
          liveSource: initialLiveSource,
        },
      ],
    ])
  );

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        filterBarRef.current &&
        !filterBarRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(null);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Prefetch silencioso das demais categorias em segundo plano para troca instantânea (0ms)
  useEffect(() => {
    const categoriesToWarm: CatalogCategory[] = ["tv", "game", "book", "actor", "director"];
    const timer = window.setTimeout(() => {
      for (const cat of categoriesToWarm) {
        const key = `${cat}|top_rated|Todos|all`;
        if (cacheRef.current.has(key)) continue;
        const params = new URLSearchParams({
          category: cat,
          ranking: "top_rated",
          page: "1",
        });
        fetch(`/api/catalog?${params.toString()}`)
          .then((res) => (res.ok ? res.json() : null))
          .then(
            (
              data: {
                items?: UnifiedMediaItem[];
                hasMore?: boolean;
                liveSource?: boolean;
              } | null
            ) => {
              if (data?.items) {
                cacheRef.current.set(key, {
                  items: data.items,
                  hasMore: Boolean(data.hasMore),
                  liveSource: Boolean(data.liveSource),
                });
              }
            }
          )
          .catch(() => {});
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const cacheKey = `${category}|${ranking}|${genreFilter}|${yearFilter}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setItems(cached.items);
      setHasMore(cached.hasMore);
      setLiveSource(cached.liveSource);
      setPage(1);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setPage(1);
      try {
        const params = new URLSearchParams({
          category,
          ranking,
          page: "1",
        });
        if (genreFilter !== "Todos") params.set("genre", genreFilter);
        if (yearFilter !== "all") params.set("year", yearFilter);
        const res = await fetch(`/api/catalog?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          items: UnifiedMediaItem[];
          hasMore: boolean;
          liveSource: boolean;
        };
        const entry = {
          items: data.items ?? [],
          hasMore: Boolean(data.hasMore),
          liveSource: Boolean(data.liveSource),
        };
        cacheRef.current.set(cacheKey, entry);
        setItems(entry.items);
        setHasMore(entry.hasMore);
        setLiveSource(entry.liveSource);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => {
      controller.abort();
    };
  }, [category, ranking, genreFilter, yearFilter]);

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        category,
        ranking,
        page: String(nextPage),
      });
      if (genreFilter !== "Todos") params.set("genre", genreFilter);
      if (yearFilter !== "all") params.set("year", yearFilter);
      const res = await fetch(`/api/catalog?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        items: UnifiedMediaItem[];
        hasMore: boolean;
      };
      setItems((prev) => {
        const seen = new Set(prev.map((x) => `${x.mediaType}:${x.externalId}`));
        const incoming = (data.items ?? []).filter(
          (x) => !seen.has(`${x.mediaType}:${x.externalId}`)
        );
        return [...prev, ...incoming];
      });
      setPage(nextPage);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setLoadingMore(false);
    }
  }

  function handleCategoryChange(nextCat: CatalogCategory) {
    setActiveSearchQuery("");
    setSearchResults(null);
    setQuickQuery("");
    setCategory(nextCat);
    setGenreFilter("Todos");
    setYearFilter("all");
  }

  function handleClearFilters() {
    setGenreFilter("Todos");
    setYearFilter("all");
  }

  function handleClearSearch() {
    setQuickQuery("");
    setActiveSearchQuery("");
    setSearchResults(null);
    setSearchLoading(false);
  }

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) {
      handleClearSearch();
      return;
    }
    setActiveSearchQuery(q);
    setSearchLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as SearchResults;
        setSearchResults(data);
      }
    } finally {
      setSearchLoading(false);
    }
  }

  const genrePills =
    category === "movie"
      ? MOVIE_GENRE_PILLS
      : category === "tv"
        ? TV_GENRE_PILLS
        : category === "game"
          ? GAME_GENRE_PILLS
          : category === "book"
            ? BOOK_GENRE_PILLS
            : [];
  const supportsFilters = genrePills.length > 0;
  const hasActiveFilters = genreFilter !== "Todos" || yearFilter !== "all";

  const visibleItems = useMemo(() => {
    if (!user || statusFilter === "all") return items;

    if (statusFilter === "backlog" || statusFilter === "favorites") {
      const targetMediaType =
        category === "actor" || category === "director" ? "person" : category;
      const itemsByKey = new Map(
        items.map((it) => [getUserLogKey(it.mediaType, it.externalId), it])
      );

      const matchedLogs = Object.values(userLogs).filter((log) => {
        if (!log.mediaType || !log.externalId || !log.titleSnapshot) return false;
        if (log.mediaType !== targetMediaType) return false;
        if (statusFilter === "backlog") return log.status === "backlog";
        return Boolean(log.isFavorite);
      });

      return matchedLogs.map((log) => {
        const key = getUserLogKey(log.mediaType!, log.externalId!);
        const existing = itemsByKey.get(key);
        if (existing) return existing;
        return {
          mediaType: log.mediaType!,
          externalId: log.externalId!,
          title: log.titleSnapshot!,
          posterUrl: log.posterSnapshot ?? null,
          rating: log.rating,
          releaseDate: null,
          year: null,
          overview: "",
          genres: [],
          subtitle: getMediaTypeLabel(log.mediaType!),
          source: "curated",
        } satisfies UnifiedMediaItem;
      });
    }

    return items.filter((item) => {
      const log = userLogs[getUserLogKey(item.mediaType, item.externalId)];
      if (statusFilter === "hide_completed") return log?.status !== "completed";
      return true;
    });
  }, [items, user, userLogs, statusFilter, category]);

  function spinRoulette() {
    const isMediaCategory =
      category === "movie" ||
      category === "tv" ||
      category === "game" ||
      category === "book";

    const hasFilterContext =
      genreFilter !== "Todos" || yearFilter !== "all" || statusFilter !== "all";

    // Se houver filtro ativo (gênero, ano ou status), sorteia exatamente dentro dos resultados filtrados
    if (hasFilterContext) {
      const mediaVisible = visibleItems.filter((item) => item.mediaType !== "person");
      const preferUnseen =
        statusFilter === "all" || statusFilter === "hide_completed"
          ? mediaVisible.filter((item) => {
              const log = userLogs[getUserLogKey(item.mediaType, item.externalId)];
              return log?.status !== "completed";
            })
          : mediaVisible;

      const pool = preferUnseen.length > 0 ? preferUnseen : mediaVisible;
      if (pool.length === 0) {
        toast("Nenhum título disponível para sortear com os filtros atuais.", "info");
        return;
      }

      const candidates =
        pool.length > 1 && roulettePick
          ? pool.filter((it) => it.externalId !== roulettePick.externalId)
          : pool;
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (picked) {
        const activeParts: string[] = [];
        if (genreFilter !== "Todos") activeParts.push(genreFilter);
        if (yearFilter !== "all") {
          const yearLabel =
            YEAR_OPTIONS.find((y) => y.value === yearFilter)?.label ?? yearFilter;
          activeParts.push(yearLabel);
        }
        if (statusFilter === "backlog") activeParts.push("Só Quero Ver");
        else if (statusFilter === "favorites") activeParts.push("Favoritos");
        else if (statusFilter === "hide_completed") activeParts.push("Não vistos");

        setRoulettePick({
          mediaType: picked.mediaType,
          externalId: picked.externalId,
          title: picked.title,
          posterUrl: picked.posterUrl,
          rating: picked.rating,
          sourceLabel:
            activeParts.length > 0
              ? `Sorteio · ${activeParts.join(" · ")}`
              : "Sorteio do filtro atual",
        });
      }
      return;
    }

    const allLogs = Object.values(userLogs).filter(
      (l): l is Required<Pick<typeof l, "mediaType" | "externalId" | "titleSnapshot">> & typeof l =>
        Boolean(l.mediaType && l.externalId && l.titleSnapshot)
    );
    const backlogSameCat = isMediaCategory
      ? allLogs.filter((l) => l.status === "backlog" && l.mediaType === category)
      : [];
    const backlogAny = allLogs.filter(
      (l) => l.status === "backlog" && l.mediaType !== "person"
    );
    const backlogPool = backlogSameCat.length > 0 ? backlogSameCat : backlogAny;

    if (backlogPool.length > 0) {
      const candidates =
        backlogPool.length > 1 && roulettePick
          ? backlogPool.filter((l) => l.externalId !== roulettePick.externalId)
          : backlogPool;
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (picked) {
        setRoulettePick({
          mediaType: picked.mediaType,
          externalId: picked.externalId,
          title: picked.titleSnapshot,
          posterUrl: picked.posterSnapshot ?? null,
          rating: picked.rating,
          sourceLabel:
            backlogSameCat.length > 0
              ? `Da sua fila Quero Ver (${getMediaTypeLabel(picked.mediaType)})`
              : "Da sua fila Quero Ver",
        });
        return;
      }
    }

    const catalogPool = items.filter((item) => {
      if (item.mediaType === "person") return false;
      const log = userLogs[getUserLogKey(item.mediaType, item.externalId)];
      return log?.status !== "completed";
    });
    if (catalogPool.length === 0) {
      toast("Nenhum título disponível para sortear nesta aba.", "info");
      return;
    }
    const candidates =
      catalogPool.length > 1 && roulettePick
        ? catalogPool.filter((it) => it.externalId !== roulettePick.externalId)
        : catalogPool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (picked) {
      setRoulettePick({
        mediaType: picked.mediaType,
        externalId: picked.externalId,
        title: picked.title,
        posterUrl: picked.posterUrl,
        rating: picked.rating,
        sourceLabel: "Descoberta do catálogo atual",
      });
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6 sm:pt-7">
      {/* Hero Metal Sapphire 300% com Cursor Spotlight + Busca Global */}
      <section
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
        }}
        className="media-hero rounded-3xl p-5 text-white sm:p-7"
      >
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wider text-sky-200 uppercase backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              {liveSource
                ? "Catálogo ao vivo · TMDB, RAWG & Open Library"
                : "Catálogo Curado · Pronto para TMDB & RAWG"}
            </span>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Descubra, acompanhe e avalie tudo em um só lugar.
            </h1>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              Onde assistir ou jogar no Brasil, melhores de cada categoria e seu diário pessoal com notas e listas.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuickQuery(val);
                  if (!val.trim() && activeSearchQuery) {
                    handleClearSearch();
                  }
                }}
                placeholder="Buscar filmes, livros, jogos ou pessoas..."
                aria-label="Buscar filmes, livros, jogos ou pessoas"
                className="h-12 w-full rounded-2xl border border-white/15 bg-white/10 pr-28 pl-10 text-sm text-white placeholder:text-slate-300/80 backdrop-blur-md transition focus:border-sky-400 focus:bg-white/15 focus:outline-none"
              />
              {quickQuery ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Limpar busca"
                  className="absolute top-1/2 right-21 -translate-y-1/2 rounded-lg p-1 text-slate-300 transition hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="submit"
                className="absolute top-1.5 right-1.5 h-9 rounded-xl bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 text-xs font-bold text-white shadow-[0_4px_14px_rgba(37,99,235,0.45)] transition hover:brightness-110 cursor-pointer"
              >
                Buscar
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Resultados da Busca Unificada (inline no Explorar) */}
      {activeSearchQuery ? (
        <section aria-label="Resultados da busca" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                Resultados para &ldquo;{activeSearchQuery}&rdquo;
              </h2>
              {searchResults ? (
                <p className="text-xs text-[var(--text-muted)]">
                  {searchResults.total} {searchResults.total === 1 ? "resultado encontrado" : "resultados encontrados"}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleClearSearch}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar busca
            </button>
          </div>

          {searchLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                />
              ))}
            </div>
          ) : searchResults && searchResults.total === 0 ? (
            <div className="media-card rounded-3xl p-10 text-center">
              <p className="font-display text-base font-bold text-[var(--text-primary)]">
                Nenhum resultado encontrado para &ldquo;{activeSearchQuery}&rdquo;.
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tente buscar com outro termo ou volte para o catálogo.
              </p>
            </div>
          ) : searchResults ? (
            <div className="space-y-8">
              {SEARCH_SECTIONS.map(({ key, label, icon: Icon }) => {
                const list = searchResults[key];
                if (!list.length) return null;
                return (
                  <div key={key} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-[var(--accent-primary-text)]" aria-hidden="true" />
                      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                        {label}
                      </h3>
                      <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-muted)]">
                        {list.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {list.map((item) => (
                        <MediaCard key={`${item.mediaType}:${item.externalId}`} item={item} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>
      ) : (
        <>
          {/* Navegação de Categorias + Ranking */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Categorias do catálogo"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {CATEGORIES.map(({ id, label, icon: Icon }) => {
            const active = category === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(id)}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "border-transparent bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#7C3AED] text-white shadow-[0_6px_20px_-4px_rgba(59,130,246,0.58)] ring-1 ring-white/25"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => setRanking("top_rated")}
            aria-pressed={ranking === "top_rated"}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
              ranking === "top_rated"
                ? "bg-[var(--surface-card)] text-[var(--status-success-text)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Melhores
          </button>
          <button
            type="button"
            onClick={() => setRanking("popular")}
            aria-pressed={ranking === "popular"}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
              ranking === "popular"
                ? "bg-[var(--surface-card)] text-[var(--accent-purple-text)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Populares
          </button>
        </div>
      </section>

      {/* Barra de Filtros Reais: Ano + Gênero (Popovers Obsidian Glass estilo JustWatch) */}
      {supportsFilters ? (
        <section
          ref={filterBarRef}
          aria-label="Filtros de ano e gênero"
          className="media-card relative z-20 flex flex-col gap-3 rounded-2xl p-3.5 sm:p-4"
        >
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            {/* Custom Dropdown: Ano */}
            <div className="relative">
              <button
                id="filter-year"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={openMenu === "year"}
                onClick={() => setOpenMenu((m) => (m === "year" ? null : "year"))}
                className={`inline-flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-xs font-bold transition cursor-pointer sm:w-auto sm:justify-start sm:px-3.5 ${
                  yearFilter !== "all" || openMenu === "year"
                    ? "border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] shadow-[0_0_16px_-4px_rgba(59,130,246,0.4)]"
                    : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary-border)]"
                }`}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {YEAR_OPTIONS.find((o) => o.value === yearFilter)?.label ?? "Todos os anos"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    openMenu === "year" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === "year" ? (
                <div
                  role="listbox"
                  aria-label="Selecionar ano"
                  className="media-card !absolute top-full left-0 z-40 mt-2 w-[320px] rounded-2xl !bg-[var(--surface-card)] p-3.5 shadow-2xl sm:w-[360px]"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                    <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                      Ano de lançamento
                    </span>
                    {yearFilter !== "all" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setYearFilter("all");
                          setOpenMenu(null);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                        Reinicializar
                      </button>
                    ) : null}
                  </div>
                  <div className="grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                    {YEAR_OPTIONS.map((opt) => {
                      const active = yearFilter === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setYearFilter(opt.value);
                            setOpenMenu(null);
                          }}
                          className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                            active
                              ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                              : "text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <Check
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? "opacity-100" : "opacity-25"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="whitespace-nowrap">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Custom Dropdown: Gêneros (estilo JustWatch 2 colunas) */}
            <div className="relative">
              <button
                id="filter-genre"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={openMenu === "genre"}
                onClick={() => setOpenMenu((m) => (m === "genre" ? null : "genre"))}
                className={`inline-flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-xs font-bold transition cursor-pointer sm:w-auto sm:justify-start sm:px-3.5 ${
                  genreFilter !== "Todos" || openMenu === "genre"
                    ? "border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft)] text-[var(--accent-purple-text)] shadow-[0_0_16px_-4px_rgba(168,85,247,0.4)]"
                    : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-purple-border)]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{genreFilter === "Todos" ? "Todos os gêneros" : genreFilter}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    openMenu === "genre" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === "genre" ? (
                <div
                  role="listbox"
                  aria-label="Selecionar gênero"
                  className="media-card !absolute top-full left-0 z-40 mt-2 w-[310px] rounded-2xl !bg-[var(--surface-card)] p-3.5 shadow-2xl sm:w-[370px]"
                >
                  <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                    <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                      Gêneros
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setGenreFilter("Todos");
                        setOpenMenu(null);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] transition hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      Reinicializar
                    </button>
                  </div>
                  <div className="grid max-h-72 grid-cols-2 gap-1 overflow-y-auto pr-1">
                    {genrePills
                      .filter((g) => g !== "Todos")
                      .sort((a, b) => a.localeCompare(b, "pt-BR"))
                      .map((g) => {
                        const active = genreFilter === g;
                        return (
                          <button
                            key={g}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              setGenreFilter(active ? "Todos" : g);
                              setOpenMenu(null);
                            }}
                            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                              active
                                ? "bg-[var(--accent-purple-soft)] text-[var(--accent-purple-text)]"
                                : "text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            <Check
                              className={`h-3.5 w-3.5 shrink-0 ${
                                active
                                  ? "text-[var(--accent-purple-text)] opacity-100"
                                  : "opacity-30"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="truncate">{g}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ) : null}
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  handleClearFilters();
                  setOpenMenu(null);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Limpar filtros
              </button>
            ) : null}
          </div>

          {/* Filtros rápidos do diário + Roleta "O que ver hoje?" */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {user ? (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por status no meu diário">
                {(
                  [
                    { id: "all", label: "Todos", icon: null },
                    { id: "hide_completed", label: "Ocultar já vistos", icon: EyeOff },
                    { id: "backlog", label: "Só Quero Ver", icon: Bookmark },
                    { id: "favorites", label: "Favoritos", icon: Heart },
                  ] as const
                ).map((chip) => {
                  const active = statusFilter === chip.id;
                  const ChipIcon = chip.icon;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(chip.id)}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {ChipIcon ? <ChipIcon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={spinRoulette}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-purple-400/40 bg-gradient-to-r from-[#2563EB]/20 to-[#7C3AED]/25 px-3.5 text-xs font-bold text-[var(--text-primary)] transition hover:brightness-115 cursor-pointer"
            >
              <Dices className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
              O que ver hoje?
            </button>
          </div>
        </section>
      ) : null}

      {/* Grid de Cards */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[2/3] animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
            />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="media-card rounded-3xl p-10 text-center">
          <p className="font-display text-base font-bold text-[var(--text-primary)]">
            {statusFilter !== "all"
              ? "Nenhum título nesta página combina com esse filtro do seu diário."
              : "Nenhum título encontrado para esses filtros."}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {statusFilter !== "all"
              ? "Tente carregar mais itens ou voltar para Todos."
              : "Tente outro ano ou gênero para explorar mais resultados."}
          </p>
          {statusFilter !== "all" ? (
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-4 text-xs font-bold text-white shadow-md transition hover:brightness-110 cursor-pointer"
            >
              Mostrar todos
            </button>
          ) : hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-4 text-xs font-bold text-white shadow-md transition hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar filtros
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <section
            aria-label="Resultados do catálogo"
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          >
            {visibleItems.map((item) => (
              <MediaCard key={`${item.mediaType}:${item.externalId}`} item={item} />
            ))}
          </section>

          {hasMore ? (
            <div className="flex flex-col items-center gap-2 pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void handleLoadMore()}
                className="inline-flex h-11 items-center gap-2 rounded-2xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-6 text-xs font-bold text-[var(--accent-primary-text)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Carregando mais...
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Carregar mais ({items.length} exibidos)
                  </>
                )}
              </button>
            </div>
          ) : null}
        </>
      )}
        </>
      )}
      {/* Modal da Roleta "O que ver hoje?" */}
      {roulettePick ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="roulette-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setRoulettePick(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Dices className="h-4 w-4 text-purple-400" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
                  {roulettePick.sourceLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRoulettePick(null)}
                aria-label="Fechar"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-center p-5 text-center">
              {roulettePick.posterUrl ? (
                <img
                  src={roulettePick.posterUrl}
                  alt={roulettePick.title}
                  className="h-60 w-40 rounded-2xl object-cover shadow-xl ring-1 ring-white/15"
                />
              ) : (
                <div className="flex h-60 w-40 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-muted)]">
                  <Film className="h-10 w-10 opacity-40" />
                </div>
              )}

              <h3
                id="roulette-title"
                className="mt-4 font-display text-lg font-extrabold text-[var(--text-primary)]"
              >
                {roulettePick.title}
              </h3>

              {roulettePick.rating !== null ? (
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
                  <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                  {roulettePick.rating.toFixed(1)}
                </span>
              ) : null}

              <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={spinRoulette}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--surface-overlay)] cursor-pointer"
                >
                  <Dices className="h-3.5 w-3.5" />
                  Sortear outro
                </button>
                <Link
                  href={`/media/${roulettePick.mediaType}/${roulettePick.externalId}`}
                  onClick={() => setRoulettePick(null)}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-3 text-xs font-bold text-white shadow-md transition hover:brightness-110"
                >
                  Abrir detalhes
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
