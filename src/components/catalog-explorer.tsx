"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clapperboard,
  Dices,
  Eye,
  EyeOff,
  Film,
  Flame,
  Gamepad2,
  Heart,
  Loader2,
  Play,
  Plus,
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
  { id: "anime", label: "Animes", icon: Sparkles },
  { id: "game", label: "Jogos", icon: Gamepad2 },
  { id: "book", label: "Livros", icon: BookOpen },
  { id: "actor", label: "Atores", icon: Users },
  { id: "director", label: "Diretores", icon: Clapperboard },
];

const ANIME_GENRE_PILLS = [
  "Todos",
  "Ação",
  "Aventura",
  "Shonen",
  "Seinen",
  "Fantasia",
  "Isekai",
  "Ficção Científica",
  "Drama",
  "Comédia",
  "Romance",
  "Suspense",
  "Mistério",
  "Sobrenatural",
  "Psicológico",
  "Terror",
  "Esportes",
  "Slice of Life",
  "Mecha",
];

const GAME_GENRE_PILLS = [
  "Todos",
  "Ação",
  "Arcade",
  "Aventura",
  "Cartas",
  "Casual",
  "Co-op",
  "Corrida",
  "Cyberpunk",
  "Esportes",
  "Estratégia",
  "Família",
  "Furtividade (Stealth)",
  "Hack and Slash",
  "Indie",
  "Luta",
  "Mafia & Gangster",
  "Metroidvania",
  "MMO / Multiplayer",
  "Mundo Aberto",
  "Plataforma",
  "Puzzle",
  "Roguelike",
  "RPG",
  "Simulação",
  "Sobrevivência",
  "Soulslike",
  "Tabuleiro",
  "Terror / Horror",
  "Tiro (FPS/TPS)",
  "Zumbis",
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
  anime: UnifiedMediaItem[];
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
  { key: "anime", label: "Animes", icon: Sparkles },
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
  const { user, userLogs, upsertUserLog, toast } = useApp();
  const [category, setCategory] = useState<CatalogCategory>("movie");
  const [ranking, setRanking] = useState<RankingKind>("top_rated");
  const [sortBy, setSortBy] = useState<"featured" | "rating" | "newest" | "az">("featured");
  const [genreFilter, setGenreFilter] = useState<string>("Todos");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "hide_completed" | "completed" | "backlog" | "favorites"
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
  const [flashedProgressKey, setFlashedProgressKey] = useState<string | null>(null);
  const filterBarRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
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
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenu(null);
        if (document.activeElement === searchInputRef.current) {
          setQuickQuery("");
          setActiveSearchQuery("");
          setSearchResults(null);
          setSearchLoading(false);
          searchInputRef.current?.blur();
        }
        return;
      }

      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        const isEditable =
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          Boolean(target?.isContentEditable);
        if (!isEditable && searchInputRef.current) {
          event.preventDefault();
          searchInputRef.current.focus();
          searchInputRef.current.select();
        }
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const prefetchCategory = useCallback((cat: CatalogCategory) => {
    const key = `${cat}|top_rated|Todos|all`;
    if (cacheRef.current.has(key)) return;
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
  }, []);

  // Prefetch escalonado das demais categorias (sem competir com os pôsteres da tela inicial)
  useEffect(() => {
    const categoriesToWarm: CatalogCategory[] = ["tv", "anime", "game", "book", "actor", "director"];
    const timers: number[] = [];
    categoriesToWarm.forEach((cat, idx) => {
      const t = window.setTimeout(() => {
        prefetchCategory(cat);
      }, 1200 + idx * 450);
      timers.push(t);
    });
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [prefetchCategory]);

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
    setStatusFilter("all");
    setSortBy("featured");
    if (activeSearchQuery) {
      handleClearSearch();
    }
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
        : category === "anime"
          ? ANIME_GENRE_PILLS
          : category === "game"
            ? GAME_GENRE_PILLS
            : category === "book"
              ? BOOK_GENRE_PILLS
              : [];
  const supportsFilters = genrePills.length > 0;
  const hasActiveFilters =
    genreFilter !== "Todos" ||
    yearFilter !== "all" ||
    statusFilter !== "all" ||
    sortBy !== "featured";

  const visibleItems = useMemo(() => {
    let baseList: UnifiedMediaItem[];

    if (!user || statusFilter === "all") {
      baseList = items;
    } else if (
      statusFilter === "backlog" ||
      statusFilter === "favorites" ||
      statusFilter === "completed"
    ) {
      const targetMediaType =
        category === "actor" || category === "director" ? "person" : category;
      const itemsByKey = new Map(
        items.map((it) => [getUserLogKey(it.mediaType, it.externalId), it])
      );

      const matchedLogs = Object.values(userLogs).filter((log) => {
        if (!log.mediaType || !log.externalId || !log.titleSnapshot) return false;
        if (log.mediaType !== targetMediaType) return false;
        if (statusFilter === "backlog") return log.status === "backlog";
        if (statusFilter === "completed") return log.status === "completed";
        return Boolean(log.isFavorite);
      });

      baseList = matchedLogs.map((log) => {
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
    } else {
      baseList = items.filter((item) => {
        const log = userLogs[getUserLogKey(item.mediaType, item.externalId)];
        if (statusFilter === "hide_completed") return log?.status !== "completed";
        return true;
      });
    }

    if (sortBy === "featured") return baseList;

    const getReleaseTs = (it: UnifiedMediaItem): number => {
      if (it.releaseDate) {
        const parsed = Date.parse(it.releaseDate);
        if (!Number.isNaN(parsed)) return parsed;
      }
      if (it.year) {
        const parsedYear = Number.parseInt(it.year, 10);
        if (!Number.isNaN(parsedYear)) return Date.UTC(parsedYear, 0, 1);
      }
      return -Infinity;
    };

    const sorted = [...baseList];
    if (sortBy === "rating") {
      sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    } else if (sortBy === "newest") {
      sorted.sort((a, b) => getReleaseTs(b) - getReleaseTs(a));
    } else if (sortBy === "az") {
      sorted.sort((a, b) =>
        a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" })
      );
    }
    return sorted;
  }, [items, user, userLogs, statusFilter, category, sortBy]);

  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const rouletteCategoryLabel: Record<CatalogCategory, string> = {
    movie: "Filmes",
    tv: "Séries",
    anime: "Animes",
    game: "Jogos",
    book: "Livros",
    actor: "Atores",
    director: "Diretores",
  };

  function spinRoulette() {
    const isPersonCategory = category === "actor" || category === "director";
    const catLabel = rouletteCategoryLabel[category] ?? "Catálogo";

    // Pool estritamente da categoria ativa (respeitando gênero, ano e filtro de status ativos)
    const basePool = isPersonCategory
      ? visibleItems.filter((item) => item.mediaType === "person")
      : visibleItems.filter((item) => item.mediaType === category);

    // Prefere itens ainda não concluídos quando o filtro é "Todos" ou "Ocultar já vistos"
    const preferUnseen =
      !isPersonCategory && (statusFilter === "all" || statusFilter === "hide_completed")
        ? basePool.filter((item) => {
            const log = userLogs[getUserLogKey(item.mediaType, item.externalId)];
            return log?.status !== "completed";
          })
        : basePool;

    const pool = preferUnseen.length > 0 ? preferUnseen : basePool;

    if (pool.length === 0) {
      toast(`Nenhum item em ${catLabel} disponível para sortear com os filtros atuais.`, "info");
      return;
    }

    const candidates =
      pool.length > 1 && roulettePick
        ? pool.filter((it) => it.externalId !== roulettePick.externalId)
        : pool;

    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (!picked) return;

    const activeParts: string[] = [catLabel];
    if (supportsFilters && genreFilter !== "Todos") activeParts.push(genreFilter);
    if (supportsFilters && yearFilter !== "all") {
      const yearLabel =
        YEAR_OPTIONS.find((y) => y.value === yearFilter)?.label ?? yearFilter;
      activeParts.push(yearLabel);
    }
    if (!isPersonCategory) {
      if (statusFilter === "backlog") activeParts.push("Quero Ver");
      else if (statusFilter === "completed") activeParts.push("Já vistos");
      else if (statusFilter === "favorites") activeParts.push("Favoritos");
      else if (statusFilter === "hide_completed") activeParts.push("Não vistos");
    }

    setRouletteSpinning(true);
    window.setTimeout(() => {
      setRoulettePick({
        mediaType: picked.mediaType,
        externalId: picked.externalId,
        title: picked.title,
        posterUrl: picked.posterUrl,
        rating: picked.rating,
        sourceLabel: `Roleta · ${activeParts.join(" · ")}`,
      });
      setRouletteSpinning(false);
    }, 220);
  }

  const continueWatchingItems = useMemo(() => {
    if (!user) return [];
    return Object.values(userLogs)
      .filter(
        (log) =>
          log.status === "in_progress" &&
          log.mediaType &&
          log.mediaType !== "person" &&
          log.externalId &&
          log.titleSnapshot
      )
      .sort((a, b) => {
        const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
        const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
        return tb - ta;
      })
      .slice(0, 8);
  }, [user, userLogs]);

  async function handleContinuePlusOne(
    e: React.MouseEvent,
    log: (typeof continueWatchingItems)[number]
  ) {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !log.mediaType || !log.externalId || !log.titleSnapshot) return;

    const key = getUserLogKey(log.mediaType, log.externalId);
    const prevVal = log.progressCurrent ?? 0;
    const nextVal = prevVal + 1;
    const total = log.progressTotal ?? null;
    const nextStatus = total && nextVal >= total ? "completed" : log.status;

    setFlashedProgressKey(key);
    window.setTimeout(() => {
      setFlashedProgressKey((curr) => (curr === key ? null : curr));
    }, 900);

    upsertUserLog(log.mediaType, log.externalId, {
      ...log,
      status: nextStatus,
      progressCurrent: nextVal,
      progressTotal: total,
      updatedAt: new Date().toISOString(),
    });

    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: log.mediaType,
          externalId: log.externalId,
          titleSnapshot: log.titleSnapshot,
          posterSnapshot: log.posterSnapshot ?? null,
          status: nextStatus,
          rating: log.rating ?? null,
          review: log.review ?? null,
          isFavorite: log.isFavorite ?? false,
          progressCurrent: nextVal,
          progressTotal: total,
        }),
      });
      if (!res.ok) {
        upsertUserLog(log.mediaType, log.externalId, log);
        toast("Não foi possível atualizar o progresso.", "error");
        return;
      }
      const unit = log.mediaType === "book" ? "Pág" : "Ep";
      toast(
        `${log.titleSnapshot}: ${unit} ${nextVal}${total ? `/${total}` : ""}`,
        "success"
      );
    } catch {
      upsertUserLog(log.mediaType, log.externalId, log);
      toast("Não foi possível atualizar o progresso.", "error");
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6 sm:pt-7">
      {/* Hero Metal Sapphire Compacto com Cursor Spotlight + Busca Global */}
      <section
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
        }}
        className="media-hero animate-section-in rounded-3xl p-4 text-white sm:px-6 sm:py-5"
      >
        <div className="relative z-10 flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-lg space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-[-0.025em] text-white sm:text-3xl">
              Explorar Catálogo
            </h1>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              Filmes, séries, animes, jogos e livros — com seu diário, notas e onde assistir.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={quickQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuickQuery(val);
                  if (!val.trim() && activeSearchQuery) {
                    handleClearSearch();
                  }
                }}
                placeholder="Buscar filmes, séries, animes, jogos ou livros..."
                aria-label="Buscar filmes, séries, animes, jogos ou livros (atalho /)"
                className="h-11 w-full rounded-full border border-white/15 bg-white/10 pr-28 pl-10 text-sm text-white placeholder:text-slate-300/80 transition focus:border-[#4d94ff] focus:bg-white/15 focus:outline-none"
              />
              {quickQuery ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Limpar busca"
                  className="absolute top-1/2 right-21 -translate-y-1/2 rounded-full p-1 text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  title="Pressione / para buscar"
                  className="pointer-events-none absolute top-1/2 right-22 hidden -translate-y-1/2 items-center justify-center rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-xs font-bold text-slate-300 sm:inline-flex"
                >
                  /
                </kbd>
              )}
              <button
                type="submit"
                className="absolute top-1.5 right-1.5 h-8 rounded-full bg-[#0066FF] px-3.5 text-xs font-extrabold text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff] cursor-pointer"
              >
                Buscar
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Continuar Assistindo / Lendo / Jogando */}
      {!activeSearchQuery && continueWatchingItems.length > 0 ? (
        <section
          aria-label="Continuar acompanhando"
          className="media-card animate-section-in rounded-3xl p-4 sm:p-5"
          style={{ animationDelay: "50ms" }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0066FF]/15 text-[#4d94ff]">
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              </span>
              <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                Continuar Assistindo
              </h2>
              <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[var(--text-muted)]">
                {continueWatchingItems.length}
              </span>
            </div>
            <Link
              href="/perfil"
              className="text-xs font-bold text-[var(--accent-primary-text)] transition hover:underline"
            >
              Ver diário
            </Link>
          </div>

          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {continueWatchingItems.map((log) => {
              const key = getUserLogKey(log.mediaType!, log.externalId!);
              const canStep =
                log.mediaType === "tv" || log.mediaType === "anime" || log.mediaType === "book";
              const cur = log.progressCurrent ?? 0;
              const tot = log.progressTotal ?? null;
              const flashed = flashedProgressKey === key;
              const pct = tot
                ? Math.min(100, Math.round((cur / tot) * 100))
                : Math.min(100, Math.max(14, cur * 8));

              return (
                <Link
                  key={key}
                  href={`/media/${log.mediaType}/${log.externalId}`}
                  className="group flex w-[250px] shrink-0 items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5 transition-all hover:border-[#0066FF]/50 hover:bg-[var(--surface-elevated)] sm:w-[270px]"
                >
                  <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-card)] ring-1 ring-inset ring-white/10">
                    {log.posterSnapshot ? (
                      <img
                        src={log.posterSnapshot}
                        alt={log.titleSnapshot ?? ""}
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                        <Film className="h-4 w-4 opacity-50" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display line-clamp-1 text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)]">
                        {log.titleSnapshot}
                      </p>
                    </div>

                    {canStep ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-muted)]">
                            {log.mediaType === "book" ? "Pág" : "Ep"} {cur}
                            {tot ? `/${tot}` : ""}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => void handleContinuePlusOne(e, log)}
                            aria-label={`Avançar +1 em ${log.titleSnapshot}`}
                            className={`inline-flex h-6 items-center gap-0.5 rounded-full border px-2 font-mono text-xs font-bold tabular-nums transition-all cursor-pointer active:scale-95 ${
                              flashed
                                ? "animate-tactile-pop border-[#22C55E]/70 bg-[#22C55E]/20 text-[#22C55E]"
                                : "border-[#0066FF]/45 bg-[#0066FF]/15 text-[var(--accent-primary-text)] hover:border-[#0066FF] hover:bg-[#0066FF] hover:text-white"
                            }`}
                          >
                            {flashed ? (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>1</span>
                          </button>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[#0066FF] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-[#0066FF]/35 bg-[#0066FF]/15 px-2 py-0.5 text-xs font-bold text-[var(--accent-primary-text)]">
                        {getMediaTypeLabel(log.mediaType!)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Resultados da Busca Unificada (inline no Explorar) */}
      {activeSearchQuery ? (
        <section aria-label="Resultados da busca" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                Resultados para &ldquo;{activeSearchQuery}&rdquo;
              </h2>
              {searchResults ? (
                <span className="inline-flex h-7 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 font-mono text-xs font-bold tabular-nums text-[var(--text-secondary)]">
                  {searchResults.total}{" "}
                  {searchResults.total === 1 ? "título" : "títulos"}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#F83A3A]/35 bg-[#F83A3A]/10 px-3.5 text-xs font-bold text-[#F83A3A] transition hover:bg-[#F83A3A]/20 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar filtros
            </button>
          </div>

          {searchLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--surface-card)]"
                >
                  <div className="skeleton-shimmer aspect-[2/3] w-full" />
                  <div className="space-y-2 p-3">
                    <div className="skeleton-shimmer h-4 w-4/5 rounded-full" />
                    <div className="skeleton-shimmer h-3 w-1/2 rounded-full" />
                  </div>
                </div>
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
                onMouseEnter={() => prefetchCategory(id)}
                onClick={() => handleCategoryChange(id)}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "border-transparent bg-[#0066FF] text-white shadow-[0_8px_22px_-6px_rgba(0,102,255,0.6)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => setRanking("top_rated")}
            aria-pressed={ranking === "top_rated"}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition cursor-pointer ${
              ranking === "top_rated"
                ? "bg-[#0066FF] text-white shadow-[0_6px_14px_-4px_rgba(0,102,255,0.55)]"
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
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition cursor-pointer ${
              ranking === "popular"
                ? "bg-[#0066FF] text-white shadow-[0_6px_14px_-4px_rgba(0,102,255,0.55)]"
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
          className="media-card relative z-20 flex flex-col gap-3 rounded-3xl p-4 sm:p-5"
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
                        className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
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
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] transition hover:text-[var(--text-primary)] cursor-pointer"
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
          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
            {user ? (
              <div
                className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
                role="group"
                aria-label="Filtrar por status no meu diário"
              >
                {(
                  [
                    { id: "all", label: "Todos", icon: null },
                    { id: "hide_completed", label: "Ocultar já vistos", icon: EyeOff },
                    { id: "completed", label: "Já vistos", icon: Eye },
                    { id: "backlog", label: "Quero Ver", icon: Bookmark },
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
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? "border-transparent bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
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
              disabled={rouletteSpinning}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#0066FF]/40 bg-[#0066FF]/15 px-3.5 text-xs font-bold text-[var(--accent-primary-text)] transition hover:bg-[#0066FF]/25 disabled:opacity-60 cursor-pointer"
            >
              <Dices
                className={`h-3.5 w-3.5 text-[#4d94ff] ${rouletteSpinning ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Roleta: {rouletteCategoryLabel[category]}
            </button>
          </div>
        </section>
      ) : (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={spinRoulette}
            disabled={rouletteSpinning}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#0066FF]/40 bg-[#0066FF]/15 px-4 text-xs font-bold text-[var(--accent-primary-text)] transition hover:bg-[#0066FF]/25 disabled:opacity-60 cursor-pointer"
          >
            <Dices
              className={`h-3.5 w-3.5 text-[#4d94ff] ${rouletteSpinning ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Roleta: {rouletteCategoryLabel[category]}
          </button>
        </div>
      )}

      {/* Barra de Ordenação + Contador ao Vivo + Limpar Filtros */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Ordenar catálogo"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {(
            [
              { id: "featured", label: "Destaque", icon: Sparkles },
              { id: "rating", label: "Melhor nota", icon: Star },
              { id: "newest", label: "Mais recentes", icon: Calendar },
              { id: "az", label: "A–Z", icon: null },
            ] as const
          ).map((opt) => {
            const active = sortBy === opt.id;
            const OptIcon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSortBy(opt.id)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "border-transparent bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
                }`}
              >
                {OptIcon ? <OptIcon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-live="polite"
            className="inline-flex h-8 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 font-mono text-xs font-bold tabular-nums text-[var(--text-secondary)]"
          >
            {visibleItems.length} {visibleItems.length === 1 ? "título" : "títulos"}
          </span>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                handleClearFilters();
                setOpenMenu(null);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#F83A3A]/35 bg-[#F83A3A]/10 px-3 text-xs font-bold text-[#F83A3A] transition hover:bg-[#F83A3A]/20 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar filtros
            </button>
          ) : null}
        </div>
      </div>

      {/* Grid de Cards */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--surface-card)]"
            >
              <div className="skeleton-shimmer aspect-[2/3] w-full" />
              <div className="space-y-2 p-3">
                <div className="skeleton-shimmer h-4 w-4/5 rounded-full" />
                <div className="skeleton-shimmer h-3 w-1/2 rounded-full" />
              </div>
            </div>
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
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0066FF] px-5 text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.55)] transition hover:bg-[#1a75ff] cursor-pointer"
            >
              Mostrar todos
            </button>
          ) : hasActiveFilters ? (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0066FF] px-5 text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.55)] transition hover:bg-[#1a75ff] cursor-pointer"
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
            className="animate-section-in grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
            style={{ animationDelay: "90ms" }}
          >
            {visibleItems.map((item, idx) => (
              <MediaCard
                key={`${item.mediaType}:${item.externalId}`}
                item={item}
                priority={idx < 8}
              />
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
                <Dices
                  className={`h-4 w-4 text-[#4d94ff] ${rouletteSpinning ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary-text)]">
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
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#FFB74A]/40 bg-[#FFB74A]/15 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-[#FFB74A]">
                  <Star className="h-3 w-3 fill-[#FFB74A] text-[#FFB74A]" />
                  {roulettePick.rating.toFixed(1)}
                </span>
              ) : null}

              <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={spinRoulette}
                  disabled={rouletteSpinning}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--surface-card)] disabled:opacity-60 cursor-pointer"
                >
                  <Dices className={`h-3.5 w-3.5 ${rouletteSpinning ? "animate-spin" : ""}`} />
                  {rouletteSpinning ? "Sorteando..." : "Sortear outro"}
                </button>
                <Link
                  href={
                    roulettePick.mediaType === "person"
                      ? `/person/${roulettePick.externalId}`
                      : `/media/${roulettePick.mediaType}/${roulettePick.externalId}`
                  }
                  onClick={() => setRoulettePick(null)}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#0066FF] px-4 text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.55)] transition hover:bg-[#1a75ff]"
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
