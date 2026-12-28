"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Flame,
  Heart,
  Laugh,
  Lightbulb,
  MessageSquare,
  Scale,
  Sparkles,
  Star,
  ThumbsUp,
  Users,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import { getConsensusBadgeClass } from "@/lib/community-ratings";
import {
  getStatusLabel,
  type MediaCommunityBreakdownDto,
  type ReviewReactionKind,
} from "@/lib/types";

interface MediaCommunitySectionProps {
  initialData: MediaCommunityBreakdownDto;
  sourceLabel: string;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60000));
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `há ${days}d`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function MediaCommunitySection({
  initialData,
  sourceLabel,
}: MediaCommunitySectionProps) {
  const { user, toast } = useApp();
  const [data, setData] = useState<MediaCommunityBreakdownDto>(initialData);
  const [busyReactionKey, setBusyReactionKey] = useState<string | null>(null);

  const refreshBreakdown = useCallback(async () => {
    const params = new URLSearchParams({
      mediaType: initialData.mediaType,
      externalId: initialData.externalId,
    });
    if (initialData.apiRating !== null) {
      params.set("apiRating", String(initialData.apiRating));
    }
    try {
      const res = await fetch(`/api/community/media?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const next = (await res.json()) as MediaCommunityBreakdownDto;
        setData(next);
      }
    } catch {
      // mantém estado atual
    }
  }, [initialData.mediaType, initialData.externalId, initialData.apiRating]);

  useEffect(() => {
    const handler = () => {
      void refreshBreakdown();
    };
    window.addEventListener("watchme:log-updated", handler);
    return () => window.removeEventListener("watchme:log-updated", handler);
  }, [refreshBreakdown]);

  async function handleReaction(logId: string, reaction: ReviewReactionKind) {
    if (!user) {
      toast("Entre na sua conta para reagir às reviews.", "info");
      return;
    }
    const key = `${logId}:${reaction}`;
    if (busyReactionKey) return;
    setBusyReactionKey(key);

    try {
      const res = await fetch("/api/community/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logId, reaction }),
      });
      if (!res.ok) {
        toast("Não foi possível registrar sua reação.", "error");
        return;
      }
      const json = (await res.json()) as {
        logId: string;
        reactions: { helpful: number; funny: number; insightful: number };
        viewerReactions: ReviewReactionKind[];
      };
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === json.logId
            ? {
                ...r,
                reactions: json.reactions,
                viewerReactions: json.viewerReactions,
              }
            : r
        ),
      }));
    } catch {
      toast("Erro de conexão ao enviar reação.", "error");
    } finally {
      setBusyReactionKey(null);
    }
  }

  const maxBucket = Math.max(1, ...data.distribution.map((b) => b.count));
  const communitySharePct =
    data.communityVotes > 0 && data.apiRating !== null
      ? Math.round((data.communityVotes / (data.communityVotes + data.priorWeight)) * 100)
      : data.communityVotes > 0
        ? 100
        : 0;
  const apiSharePct = 100 - communitySharePct;

  return (
    <section className="space-y-6">
      {/* Placar Ponderado (Watch Me Score = Comunidade + API) */}
      <div className="media-card shimmer-top shimmer-blue rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                Placar Watch Me (Média Ponderada)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Combina avaliações da comunidade com a nota oficial ({sourceLabel})
              </p>
            </div>
          </div>

          {data.consensus ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${getConsensusBadgeClass(
                data.consensus
              )}`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {data.consensus.label} · {data.consensus.positivePct}%
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)]">
              Seja o primeiro a avaliar
            </span>
          )}
        </div>

        {/* 3 Cartões de Nota: Ponderada | Comunidade | API */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)]/60 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary-text)]">
              Nota Ponderada
            </p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {data.weightedRating !== null ? data.weightedRating.toFixed(1) : "—"}
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">/ 10</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              {data.communityVotes > 0
                ? `${communitySharePct}% comunidade · ${apiSharePct}% ${sourceLabel}`
                : `100% ${sourceLabel} (aguardando votos)`}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/80 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Comunidade Watch Me
            </p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-extrabold tabular-nums text-amber-400">
                {data.communityRating10 !== null ? data.communityRating10.toFixed(1) : "—"}
              </span>
              {data.communityRating5 !== null ? (
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  (★ {data.communityRating5.toFixed(1)}/5)
                </span>
              ) : null}
            </div>
            <p className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3 text-[var(--accent-primary-text)]" />
                {data.communityVotes} {data.communityVotes === 1 ? "voto" : "votos"}
              </span>
              {data.favoritesCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-rose-400">
                  <Heart className="h-3 w-3 fill-current" />
                  {data.favoritesCount}
                </span>
              ) : null}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/80 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Nota {sourceLabel}
            </p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-extrabold tabular-nums text-[var(--status-success-text)]">
                {data.apiRating !== null ? data.apiRating.toFixed(1) : "—"}
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">/ 10</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Peso base: {data.priorWeight} votos virtuais
            </p>
          </div>
        </div>

        {/* Histograma Letterboxd 1★ a 5★ */}
        {data.communityVotes > 0 ? (
          <div className="mt-4 space-y-1.5 border-t border-[var(--border-subtle)] pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Distribuição da Comunidade
            </p>
            <div className="grid grid-cols-5 gap-2 pt-1">
              {data.distribution.map((b) => {
                const pct = Math.round((b.count / maxBucket) * 100);
                return (
                  <div key={b.star} className="flex flex-col items-center gap-1">
                    <div className="flex h-14 w-full items-end overflow-hidden rounded-lg bg-[var(--surface-subtle)] p-1">
                      <div
                        className="w-full rounded-md bg-gradient-to-t from-[#0066FF] to-[#4d94ff] transition-all duration-300"
                        style={{ height: `${b.count > 0 ? Math.max(16, pct) : 0}%` }}
                      />
                    </div>
                    <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-bold text-[var(--text-secondary)]">
                      {b.star}
                      <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                      {b.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Reviews da Comunidade (Steam + Letterboxd) */}
      <div className="media-card shimmer-top shimmer-purple rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare
              className="h-4 w-4 text-[var(--accent-primary-text)]"
              aria-hidden="true"
            />
            <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
              Reviews da Comunidade ({data.reviews.length})
            </h2>
          </div>
          <Link
            href="/comunidade"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary-text)] hover:underline"
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Ver Hub da Comunidade
          </Link>
        </div>

        {data.reviews.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-4 py-6 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Nenhuma avaliação da comunidade ainda
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Use o painel ao lado para dar sua nota e escrever a primeira review (+40 XP na Liga!).
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {data.reviews.map((rev) => {
              const recommended = rev.rating !== null && rev.rating >= 3.5;
              const notRecommended = rev.rating !== null && rev.rating < 2.5;
              return (
                <li
                  key={rev.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/75 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold text-white shadow-sm"
                        style={{ backgroundColor: rev.author.avatarColor }}
                      >
                        {rev.author.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                            {rev.author.name}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            @{rev.author.username}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                          <span>{getStatusLabel(rev.mediaType, rev.status)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(rev.updatedAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {recommended ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                          <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                          Recomenda
                        </span>
                      ) : notRecommended ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                          Não recomenda
                        </span>
                      ) : null}

                      {rev.rating !== null ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums text-amber-300">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {rev.rating.toFixed(1)}
                        </span>
                      ) : null}

                      {rev.isFavorite ? (
                        <span
                          title="Favorito"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/15 text-rose-400"
                        >
                          <Heart className="h-3 w-3 fill-current" aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {rev.review ? (
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {rev.review}
                    </p>
                  ) : null}

                  {/* Reações estilo Steam: Útil · Engraçado · Genial */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                    {(
                      [
                        { id: "helpful", label: "Útil", icon: ThumbsUp },
                        { id: "funny", label: "Engraçado", icon: Laugh },
                        { id: "insightful", label: "Genial", icon: Lightbulb },
                      ] as const
                    ).map((btn) => {
                      const active = rev.viewerReactions.includes(btn.id);
                      const count = rev.reactions[btn.id];
                      const Icon = btn.icon;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          disabled={busyReactionKey !== null}
                          onClick={() => void handleReaction(rev.id, btn.id)}
                          aria-pressed={active}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                            active
                              ? "border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                              : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{btn.label}</span>
                          {count > 0 ? (
                            <span className="font-mono text-[11px] tabular-nums opacity-90">
                              {count}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
