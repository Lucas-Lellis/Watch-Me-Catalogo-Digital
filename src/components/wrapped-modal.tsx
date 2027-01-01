"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  Film,
  Gamepad2,
  Sparkles,
  Star,
  Trophy,
  Tv,
  X,
} from "lucide-react";
import type { MediaLogDto } from "@/lib/types";

interface WrappedModalProps {
  open: boolean;
  onClose: () => void;
  userName: string;
  logs: MediaLogDto[];
}

export function WrappedModal({
  open,
  onClose,
  userName,
  logs,
}: WrappedModalProps) {
  const currentYear = new Date().getFullYear();
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const yearLogs = logs.filter((l) => {
      const y = new Date(l.updatedAt || l.loggedAt).getFullYear();
      return y === currentYear && l.mediaType !== "person";
    });
    const base = yearLogs.length > 0 ? yearLogs : logs.filter((l) => l.mediaType !== "person");
    const completed = base.filter((l) => l.status === "completed");

    const counts = {
      movie: completed.filter((l) => l.mediaType === "movie").length,
      tv: completed.filter((l) => l.mediaType === "tv").length,
      anime: completed.filter((l) => l.mediaType === "anime").length,
      game: completed.filter((l) => l.mediaType === "game").length,
      book: completed.filter((l) => l.mediaType === "book").length,
    };

    const rated = base.filter((l) => typeof l.rating === "number" && l.rating > 0);
    const avg =
      rated.length > 0
        ? rated.reduce((s, l) => s + (l.rating ?? 0), 0) / rated.length
        : null;

    const top5 = [...rated]
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 5);

    const catEntries = [
      { label: "Filmes", count: counts.movie },
      { label: "Séries", count: counts.tv },
      { label: "Animes", count: counts.anime },
      { label: "Jogos", count: counts.game },
      { label: "Livros", count: counts.book },
    ].sort((a, b) => b.count - a.count);

    const activeCategories = catEntries.filter((c) => c.count > 0);

    return {
      isAllTime: yearLogs.length === 0,
      totalCompleted: completed.length,
      counts,
      avg,
      top5,
      favoriteCategory: catEntries[0]?.count ? catEntries[0].label : "Variado",
      activeCategories,
    };
  }, [logs, currentYear]);

  const summaryText = useMemo(() => {
    const periodLabel = stats.isAllTime ? "Geral" : String(currentYear);
    const firstName = userName.split(" ")[0] || userName;
    const lines: string[] = [
      `🎬 Watch Me Wrapped ${periodLabel} — ${firstName}`,
      "",
      `✅ Concluídos: ${stats.totalCompleted} ${stats.totalCompleted === 1 ? "título" : "títulos"}`,
    ];

    if (stats.activeCategories.length > 0) {
      const breakdown = stats.activeCategories
        .map((c) => `${c.count} ${c.label.toLowerCase()}`)
        .join(" · ");
      lines.push(`📊 Categorias: ${breakdown}`);
    }

    const favLine = `💙 Favoritos: ${stats.favoriteCategory}${
      stats.avg !== null ? ` · Nota média: ★ ${stats.avg.toFixed(1)}/5` : ""
    }`;
    lines.push(favLine);

    if (stats.top5.length > 0) {
      lines.push("", `🏆 Top ${stats.top5.length}:`);
      stats.top5.forEach((item, idx) => {
        const ratingStr =
          item.rating !== null ? ` (★ ${item.rating.toFixed(1)})` : "";
        lines.push(`${idx + 1}. ${item.titleSnapshot}${ratingStr}`);
      });
    }

    return lines.join("\n");
  }, [stats, currentYear, userName]);

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = summaryText;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Retrospectiva Watch Me"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="media-hero relative max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#090B0E] p-6 text-white shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar retrospectiva"
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-6">
          <div className="flex flex-col gap-3 pr-10 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.18em] text-[#4d94ff] uppercase">
                Watch Me Wrapped · {stats.isAllTime ? "Geral" : currentYear}
              </p>
              <h2 className="font-display mt-1 text-2xl font-extrabold sm:text-3xl">
                Sua Retrospectiva, {userName.split(" ")[0]}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-xs font-extrabold transition-all cursor-pointer active:scale-95 ${
                copied
                  ? "bg-[#22C55E] text-[#090B0E] shadow-[0_8px_20px_-6px_rgba(34,197,94,0.6)]"
                  : "bg-[#0066FF] text-white shadow-[0_8px_22px_-6px_rgba(0,102,255,0.65)] hover:bg-[#1a75ff]"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copiar resumo do ano</span>
                </>
              )}
            </button>
          </div>

          {/* Bento resumo principal */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-[#12161D] p-4">
              <p className="text-xs font-bold text-slate-400">Total concluído</p>
              <p className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-white">
                {stats.totalCompleted}
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-[#12161D] p-4">
              <p className="text-xs font-bold text-slate-400">Categoria favorita</p>
              <p className="mt-1 font-display text-xl font-extrabold text-[#4d94ff]">
                {stats.favoriteCategory}
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-[#12161D] p-4">
              <p className="text-xs font-bold text-slate-400">Nota média</p>
              <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-3xl font-extrabold tabular-nums text-[#FFB74A]">
                <Star className="h-5 w-5 fill-[#FFB74A] text-[#FFB74A]" aria-hidden="true" />
                {stats.avg !== null ? stats.avg.toFixed(1) : "—"}
              </p>
            </div>
          </div>

          {/* Bento por categoria */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: "Filmes", val: stats.counts.movie, icon: Film, color: "text-[#4d94ff]" },
              { label: "Séries", val: stats.counts.tv, icon: Tv, color: "text-[#22C55E]" },
              { label: "Animes", val: stats.counts.anime, icon: Sparkles, color: "text-pink-400" },
              { label: "Jogos", val: stats.counts.game, icon: Gamepad2, color: "text-purple-400" },
              { label: "Livros", val: stats.counts.book, icon: BookOpen, color: "text-[#FFB74A]" },
            ].map(({ label, val, icon: Icon, color }) => (
              <div
                key={label}
                className="rounded-3xl border border-white/10 bg-[#12161D] p-3.5 text-center"
              >
                <Icon className={`mx-auto h-4 w-4 ${color}`} aria-hidden="true" />
                <p className="mt-2 font-mono text-2xl font-extrabold leading-none tabular-nums text-white">
                  {val}
                </p>
                <p className="mt-1.5 text-xs font-bold text-slate-400">
                  {label}
                </p>
              </div>
            ))}
          </div>

          {stats.top5.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#FFB74A]" aria-hidden="true" />
                <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-white/90">
                  Seu Top {stats.top5.length}
                </h3>
              </div>
              <div className="space-y-2">
                {stats.top5.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#12161D] px-3.5 py-2.5"
                  >
                    <span className="w-7 font-mono text-sm font-extrabold tabular-nums text-[#FFB74A]">
                      #{idx + 1}
                    </span>
                    {item.posterSnapshot ? (
                      <img
                        src={item.posterSnapshot}
                        alt={item.titleSnapshot}
                        className="h-11 w-8 shrink-0 rounded-lg object-cover ring-1 ring-white/10"
                      />
                    ) : null}
                    <span className="min-w-0 flex-1 truncate font-display text-sm font-bold text-white">
                      {item.titleSnapshot}
                    </span>
                    {item.rating !== null ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FFB74A]/35 bg-[#FFB74A]/15 px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums text-[#FFB74A]">
                        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        {item.rating.toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="rounded-3xl border border-white/10 bg-[#12161D] p-5 text-center text-xs text-slate-300">
              Avalie suas obras favoritas para montar seu Top 5 na retrospectiva!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
