"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Film, Gamepad2, Search, Tv, Users, X } from "lucide-react";
import { MediaCard } from "@/components/media-card";
import type { UnifiedMediaItem } from "@/lib/types";

interface SearchResults {
  movies: UnifiedMediaItem[];
  tv: UnifiedMediaItem[];
  games: UnifiedMediaItem[];
  books: UnifiedMediaItem[];
  people: UnifiedMediaItem[];
  total: number;
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQ = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQ);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    setQuery(initialQ);
    if (!initialQ.trim()) {
      setResults(null);
      return;
    }
    let active = true;
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(initialQ.trim())}`)
      .then((res) => res.json())
      .then((data: SearchResults) => {
        if (active) setResults(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialQ]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.replace(q ? `/buscar?q=${encodeURIComponent(q)}` : "/buscar");
  }

  const sections: Array<{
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

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
      <section className="media-card shimmer-top shimmer-blue rounded-3xl p-5 sm:p-6">
        <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
          Busca Global Unificada
        </h1>
        <form onSubmit={onSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Digite o nome de um filme, série, jogo, livro, ator ou diretor..."
              className="h-12 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pr-10 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  router.replace("/buscar");
                }}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <button
            type="submit"
            className="h-12 shrink-0 rounded-2xl bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-5 text-sm font-bold text-white shadow-[0_6px_18px_-4px_rgba(37,99,235,0.5)] transition hover:brightness-110 cursor-pointer"
          >
            Buscar
          </button>
        </form>
      </section>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
          ))}
        </div>
      ) : results && results.total === 0 ? (
        <div className="media-card rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Nenhum resultado encontrado para &ldquo;{initialQ}&rdquo;.
          </p>
        </div>
      ) : results ? (
        <div className="space-y-8">
          {sections.map(({ key, label, icon: Icon }) => {
            const list = results[key];
            if (!list.length) return null;
            return (
              <section key={key} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[var(--accent-primary-text)]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {label}
                  </h2>
                  <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-muted)]">
                    {list.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {list.map((item) => (
                    <MediaCard key={`${item.mediaType}:${item.externalId}`} item={item} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : null}
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Carregando busca...</div>}>
      <SearchContent />
    </Suspense>
  );
}
