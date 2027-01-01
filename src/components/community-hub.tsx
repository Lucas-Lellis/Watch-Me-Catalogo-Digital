"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Bookmark,
  BookOpen,
  Crown,
  Film,
  Flame,
  Gamepad2,
  Heart,
  Laugh,
  Lightbulb,
  ListChecks,
  LogIn,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  ThumbsUp,
  Trophy,
  Tv,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import { getConsensusBadgeClass } from "@/lib/community-ratings";
import {
  getMediaTypeLabel,
  getStatusLabel,
  type CommunityHubDto,
  type MediaType,
  type ReviewReactionKind,
} from "@/lib/types";

type CommunityTab = "feed" | "league" | "top" | "lists";
type FeedMediaFilter = "all" | "movie" | "tv" | "anime" | "game" | "book";

function formatPublishedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getMediaHref(mediaType: MediaType, externalId: string): string {
  return mediaType === "person"
    ? `/person/${externalId}`
    : `/media/${mediaType}/${externalId}`;
}

function MediaIcon({ type, className }: { type: MediaType; className?: string }) {
  if (type === "movie") return <Film className={className} aria-hidden="true" />;
  if (type === "tv") return <Tv className={className} aria-hidden="true" />;
  if (type === "game") return <Gamepad2 className={className} aria-hidden="true" />;
  return <BookOpen className={className} aria-hidden="true" />;
}

function CompatibilityRing({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped >= 80 ? "#22C55E" : clamped >= 60 ? "#0066FF" : "#FFB74A";
  const badgeBg =
    clamped >= 80
      ? "rgba(34, 197, 94, 0.1)"
      : clamped >= 60
        ? "rgba(0, 102, 255, 0.12)"
        : "rgba(255, 183, 74, 0.12)";

  return (
    <div
      className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
      style={{ backgroundColor: badgeBg }}
      aria-label={`Compatibilidade de ${clamped}%`}
    >
      <svg
        viewBox="0 0 46 46"
        className="h-12 w-12 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="23"
          cy="23"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="3.5"
        />
        <circle
          cx="23"
          cy="23"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)" }}
        />
      </svg>
      <span
        className="absolute font-mono text-xs font-extrabold leading-none tabular-nums"
        style={{ color: strokeColor }}
      >
        {clamped}%
      </span>
    </div>
  );
}

export function CommunityHub({ initialData }: { initialData: CommunityHubDto }) {
  const { user, userLogs, toast } = useApp();
  const [data, setData] = useState<CommunityHubDto>(initialData);
  const [activeTab, setActiveTab] = useState<CommunityTab>("feed");
  const [mediaFilter, setMediaFilter] = useState<FeedMediaFilter>("all");
  const [feedQuery, setFeedQuery] = useState("");
  const [onlyWithReview, setOnlyWithReview] = useState(false);
  const [onlyBothWant, setOnlyBothWant] = useState(false);
  const [nightMatchFriendId, setNightMatchFriendId] = useState<string | null>(null);
  const [showNightMatch, setShowNightMatch] = useState(false);
  const [busyReactionKey, setBusyReactionKey] = useState<string | null>(null);

  // Compatibilidade / Match de gosto + "O que ambos querem ver"
  const friendMatches = useMemo(() => {
    if (!user) return [];
    const byAuthor = new Map<
      string,
      {
        author: { id: string; name: string; avatarColor: string };
        diffs: number[];
        sharedBacklog: Array<{
          mediaType: MediaType;
          externalId: string;
          title: string;
          posterSnapshot: string | null;
        }>;
      }
    >();

    for (const entry of data.feed) {
      if (entry.author.id === user.id) continue;
      const myLog = userLogs[`${entry.mediaType}:${entry.externalId}`];
      if (!myLog) continue;

      let bucket = byAuthor.get(entry.author.id);
      if (!bucket) {
        bucket = {
          author: {
            id: entry.author.id,
            name: entry.author.name,
            avatarColor: entry.author.avatarColor,
          },
          diffs: [],
          sharedBacklog: [],
        };
        byAuthor.set(entry.author.id, bucket);
      }

      if (
        typeof entry.rating === "number" &&
        typeof myLog.rating === "number"
      ) {
        bucket.diffs.push(Math.abs(entry.rating - myLog.rating));
      }
      if (
        entry.status === "backlog" &&
        myLog.status === "backlog" &&
        !bucket.sharedBacklog.some(
          (x) => x.mediaType === entry.mediaType && x.externalId === entry.externalId
        )
      ) {
        bucket.sharedBacklog.push({
          mediaType: entry.mediaType,
          externalId: entry.externalId,
          title: entry.titleSnapshot,
          posterSnapshot: entry.posterSnapshot ?? null,
        });
      }
    }

    return Array.from(byAuthor.values())
      .filter((b) => b.diffs.length > 0 || b.sharedBacklog.length > 0)
      .map((b) => {
        const avgDiff =
          b.diffs.length > 0
            ? b.diffs.reduce((s, d) => s + d, 0) / b.diffs.length
            : 1;
        const matchPct =
          b.diffs.length > 0
            ? Math.max(25, Math.min(100, Math.round((1 - avgDiff / 4.5) * 100)))
            : 75;
        return {
          ...b,
          commonRated: b.diffs.length,
          matchPct,
        };
      })
      .sort((a, b) => b.matchPct - a.matchPct)
      .slice(0, 4);
  }, [user, userLogs, data.feed]);

  const sharedBacklogItems = useMemo(() => {
    const map = new Map<
      string,
      {
        mediaType: MediaType;
        externalId: string;
        title: string;
        posterSnapshot: string | null;
        friends: Array<{ id: string; name: string; avatarColor: string }>;
      }
    >();

    for (const fm of friendMatches) {
      if (nightMatchFriendId && fm.author.id !== nightMatchFriendId) continue;
      for (const item of fm.sharedBacklog) {
        const key = `${item.mediaType}:${item.externalId}`;
        const existing = map.get(key);
        if (existing) {
          if (!existing.friends.some((f) => f.id === fm.author.id)) {
            existing.friends.push(fm.author);
          }
        } else {
          map.set(key, {
            ...item,
            friends: [fm.author],
          });
        }
      }
    }

    return Array.from(map.values());
  }, [friendMatches, nightMatchFriendId]);

  const allSharedBacklogKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const fm of friendMatches) {
      for (const item of fm.sharedBacklog) {
        keys.add(`${item.mediaType}:${item.externalId}`);
      }
    }
    return keys;
  }, [friendMatches]);

  const filteredFeed = useMemo(() => {
    const q = feedQuery.trim().toLowerCase();
    return data.feed.filter((item) => {
      if (mediaFilter !== "all" && item.mediaType !== mediaFilter) return false;
      if (onlyWithReview && !item.review?.trim()) return false;
      if (
        onlyBothWant &&
        !allSharedBacklogKeys.has(`${item.mediaType}:${item.externalId}`)
      ) {
        return false;
      }
      if (
        q &&
        !item.titleSnapshot.toLowerCase().includes(q) &&
        !item.author.name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    data.feed,
    mediaFilter,
    onlyWithReview,
    onlyBothWant,
    allSharedBacklogKeys,
    feedQuery,
  ]);

  async function handleReaction(logId: string, reaction: ReviewReactionKind) {
    if (!user) {
      toast("Entre na sua conta para reagir às reviews.", "info");
      return;
    }
    if (busyReactionKey) return;
    setBusyReactionKey(`${logId}:${reaction}`);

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
        feed: prev.feed.map((item) =>
          item.id === json.logId
            ? {
                ...item,
                reactions: json.reactions,
                viewerReactions: json.viewerReactions,
              }
            : item
        ),
      }));
    } catch {
      toast("Erro de conexão ao enviar reação.", "error");
    } finally {
      setBusyReactionKey(null);
    }
  }

  const viewer = data.viewerProfile;
  const leagueProgressPct = useMemo(() => {
    if (!viewer) return 0;
    if (viewer.league.nextMinXp === null) return 100;
    const span = viewer.league.nextMinXp - viewer.league.minXp;
    const current = viewer.xp - viewer.league.minXp;
    return Math.max(4, Math.min(100, Math.round((current / Math.max(1, span)) * 100)));
  }, [viewer]);

  const unlockedBadgesCount = viewer
    ? viewer.badges.filter((b) => b.unlocked).length
    : 0;

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-5 pb-24 sm:px-6 md:pb-12">
      {/* Hero Impact Premium compacto */}
      <section className="media-hero rounded-3xl p-5 text-white sm:p-6">
        <div className="relative z-10 grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[10px] font-bold tracking-[0.18em] text-sky-300 uppercase">
              <Users className="h-3 w-3" aria-hidden="true" />
              Comunidade WatchMe
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Feed, Ligas e Notas da Galera
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              Suas avaliações entram na média ponderada do catálogo, somam XP para subir de liga e rendem reações da comunidade.
            </p>

            {/* Mini Bento de métricas globais */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2">
                <p className="font-mono text-base font-extrabold leading-none tabular-nums text-white">
                  {data.stats.membersCount}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-slate-300">Membros</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2">
                <p className="font-mono text-base font-extrabold leading-none tabular-nums text-amber-300">
                  {data.stats.totalLogs}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-slate-300">Registros</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2">
                <p className="font-mono text-base font-extrabold leading-none tabular-nums text-emerald-300">
                  {data.stats.totalReviews}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-slate-300">Reviews</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2">
                <p className="font-mono text-base font-extrabold leading-none tabular-nums text-sky-300">
                  {data.stats.totalReactions}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-slate-300">Reações</p>
              </div>
            </div>
          </div>

          {/* Cartão pessoal (Liga + Ofensiva + XP — sem backdrop-blur) */}
          {viewer ? (
            <div className="rounded-3xl border border-white/12 bg-white/[0.05] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-extrabold text-white shadow-md ring-2 ring-white/20"
                    style={{ backgroundColor: viewer.avatarColor }}
                  >
                    {viewer.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-extrabold text-white">
                      {viewer.name}
                    </p>
                    <p
                      className="inline-flex items-center gap-1 text-xs font-bold"
                      style={{ color: viewer.league.color }}
                    >
                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                      {viewer.league.name}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 font-mono text-xs font-extrabold tabular-nums text-amber-300">
                  <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {viewer.streakDays}d
                </div>
              </div>

              {/* Barra de XP para próxima liga */}
              <div className="mt-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-mono font-bold tabular-nums text-sky-300">
                    <Zap className="h-3.5 w-3.5 fill-sky-400 text-sky-400" aria-hidden="true" />
                    {viewer.xp} XP
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-300">
                    {viewer.league.nextMinXp !== null
                      ? `Faltam ${Math.max(0, viewer.league.nextMinXp - viewer.xp)} XP`
                      : "Liga Máxima"}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0066FF] to-[#22C55E] transition-all duration-500"
                    style={{ width: `${leagueProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Award className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  {unlockedBadgesCount}/{viewer.badges.length} conquistas
                </span>
                <span className="font-mono tabular-nums">
                  {viewer.reviewsCount} reviews · {viewer.helpfulReceived} úteis
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-white/12 bg-white/[0.05] p-5">
              <p className="font-display text-base font-extrabold text-white">
                Entre na Liga WatchMe
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Avalie obras, ganhe XP por cada review, desbloqueie conquistas e acompanhe sua ofensiva.
              </p>
              <Link
                href="/login"
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#0066FF] px-5 text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.65)] transition hover:bg-[#1a75ff]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Entrar ou Criar Conta
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Compatibilidade / Match com amigos na Comunidade */}
      {user && friendMatches.length > 0 ? (
        <section className="media-card shimmer-top shimmer-blue rounded-3xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0066FF]/15 text-[#4d94ff]">
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                  Match de Gosto com a Comunidade
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Afinidade baseada nas notas e listas em comum
                </p>
              </div>
            </div>

            {allSharedBacklogKeys.size > 0 ? (
              <button
                type="button"
                aria-pressed={showNightMatch}
                onClick={() => {
                  setNightMatchFriendId(null);
                  setShowNightMatch((v) => !v);
                }}
                className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-xs font-extrabold transition-all cursor-pointer ${
                  showNightMatch
                    ? "border-transparent bg-[#0066FF] text-white shadow-[0_8px_22px_-6px_rgba(0,102,255,0.65)]"
                    : "border-[#0066FF]/45 bg-[#0066FF]/15 text-[var(--accent-primary-text)] hover:bg-[#0066FF] hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>O que ambos querem ver</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-xs font-extrabold leading-none tabular-nums ${
                    showNightMatch
                      ? "bg-white/20 text-white"
                      : "bg-[#0066FF]/20 text-[var(--accent-primary-text)]"
                  }`}
                >
                  {allSharedBacklogKeys.size}
                </span>
              </button>
            ) : null}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {friendMatches.map((fm) => {
              const isSelectedFriend =
                showNightMatch && nightMatchFriendId === fm.author.id;
              return (
                <div
                  key={fm.author.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    isSelectedFriend
                      ? "border-[#0066FF]/60 bg-[#0066FF]/10"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]/85 hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-xs font-extrabold text-white shadow-sm"
                        style={{ backgroundColor: fm.author.avatarColor }}
                      >
                        {fm.author.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-extrabold text-[var(--text-primary)]">
                          {fm.author.name}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                          {fm.commonRated} em comum
                        </p>
                      </div>
                    </div>
                    <CompatibilityRing pct={fm.matchPct} />
                  </div>

                  {fm.sharedBacklog.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSelectedFriend) {
                          setNightMatchFriendId(null);
                          setShowNightMatch(false);
                        } else {
                          setNightMatchFriendId(fm.author.id);
                          setShowNightMatch(true);
                        }
                      }}
                      className={`inline-flex h-8 w-full items-center justify-between gap-2 rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                        isSelectedFriend
                          ? "border-transparent bg-[#0066FF] text-white"
                          : "border-[#0066FF]/35 bg-[#0066FF]/12 text-[var(--accent-primary-text)] hover:border-[#0066FF] hover:bg-[#0066FF]/20"
                      }`}
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                        <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {fm.sharedBacklog.length === 1
                            ? fm.sharedBacklog[0].title
                            : "O que ambos querem ver"}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-xs font-extrabold leading-none tabular-nums ${
                          isSelectedFriend
                            ? "bg-white/20 text-white"
                            : "bg-[#0066FF]/20 text-[var(--accent-primary-text)]"
                        }`}
                      >
                        {fm.sharedBacklog.length}
                      </span>
                    </button>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      Sem títulos em comum no Quero Ver
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {showNightMatch && sharedBacklogItems.length > 0 ? (
            <div className="mt-4 rounded-2xl border border-[#0066FF]/30 bg-[#090B0E]/60 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#4d94ff]" aria-hidden="true" />
                  <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                    Match da Noite · O que ambos querem ver
                  </h3>
                  <span className="rounded-full bg-[#0066FF]/20 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#4d94ff]">
                    {sharedBacklogItems.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowNightMatch(false);
                    setNightMatchFriendId(null);
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Fechar
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {sharedBacklogItems.map((item) => (
                  <Link
                    key={`${item.mediaType}:${item.externalId}`}
                    href={getMediaHref(item.mediaType, item.externalId)}
                    className="group flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2.5 transition hover:border-[#0066FF]/55"
                  >
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-subtle)] ring-1 ring-white/10">
                      {item.posterSnapshot ? (
                        <img
                          src={item.posterSnapshot}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                          <MediaIcon type={item.mediaType} className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                        {getMediaTypeLabel(item.mediaType)} · com{" "}
                        {item.friends.map((f) => f.name.split(" ")[0]).join(", ")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Navegação por Abas com contadores */}
      <div className="flex justify-center sm:justify-start">
        <div
          role="tablist"
          aria-label="Seções da comunidade"
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1"
        >
          {(
            [
              { id: "feed", label: "Feed", count: data.feed.length, icon: MessageSquare },
              { id: "league", label: "Liga", count: data.leaderboard.length, icon: Trophy },
              { id: "top", label: "Top Comunidade", count: data.topMedia.length, icon: Sparkles },
              { id: "lists", label: "Listas", count: data.publicLists.length, icon: ListChecks },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold leading-none tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[var(--surface-card)] text-[var(--text-muted)]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ABA 1: FEED (Letterboxd + Steam) */}
      {activeTab === "feed" ? (
        <section className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "movie", label: "Filmes" },
                  { id: "tv", label: "Séries" },
                  { id: "anime", label: "Animes" },
                  { id: "game", label: "Jogos" },
                  { id: "book", label: "Livros" },
                ] as const
              ).map((chip) => {
                const active = mediaFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setMediaFilter(chip.id)}
                    className={`h-8 rounded-full border px-3.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? "border-transparent bg-[#0066FF] text-white"
                        : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setOnlyWithReview((v) => !v)}
                aria-pressed={onlyWithReview}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition cursor-pointer ${
                  onlyWithReview
                    ? "border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Só reviews
              </button>

              {allSharedBacklogKeys.size > 0 ? (
                <button
                  type="button"
                  onClick={() => setOnlyBothWant((v) => !v)}
                  aria-pressed={onlyBothWant}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-extrabold transition cursor-pointer ${
                    onlyBothWant
                      ? "border-transparent bg-[#22C55E] text-[#090B0E] shadow-[0_6px_16px_-4px_rgba(34,197,94,0.55)]"
                      : "border-[#22C55E]/40 bg-[#22C55E]/12 text-[#4ade80] hover:border-[#22C55E] hover:bg-[#22C55E]/20"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>O que ambos querem ver</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-xs font-extrabold leading-none tabular-nums ${
                      onlyBothWant
                        ? "bg-black/15 text-[#090B0E]"
                        : "bg-[#22C55E]/20 text-[#4ade80]"
                    }`}
                  >
                    {allSharedBacklogKeys.size}
                  </span>
                </button>
              ) : null}
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={feedQuery}
                onChange={(e) => setFeedQuery(e.target.value)}
                placeholder="Filtrar obra ou membro..."
                aria-label="Filtrar feed por obra ou membro"
                className="h-9 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] pr-8 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {feedQuery ? (
                <button
                  type="button"
                  onClick={() => setFeedQuery("")}
                  aria-label="Limpar busca do feed"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {filteredFeed.length === 0 ? (
            <div className="media-card rounded-3xl p-8 text-center">
              <p className="font-display text-base font-bold text-[var(--text-primary)]">
                Nenhuma atividade encontrada neste filtro
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Avalie um filme, série, jogo ou livro no catálogo para aparecer no feed da comunidade.
              </p>
            </div>
          ) : (
            <div className="mx-auto flex max-w-2xl flex-col gap-5">
              {filteredFeed.map((item) => {
                const href = getMediaHref(item.mediaType, item.externalId);
                const recommended = item.rating !== null && item.rating >= 3.5;
                const notRecommended = item.rating !== null && item.rating < 2.5;
                const filledStars =
                  item.rating !== null ? Math.round(item.rating) : 0;

                return (
                  <article
                    key={item.id}
                    className="media-card flex flex-col gap-4 rounded-3xl p-5 sm:p-6"
                  >
                    {/* Cabeçalho: Nome da pessoa + Dia publicado */}
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-extrabold text-white shadow-sm"
                          style={{ backgroundColor: item.author.avatarColor }}
                        >
                          {item.author.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-extrabold text-[var(--text-primary)] sm:text-base">
                            {item.author.name}
                          </p>
                          <p className="font-mono text-[11px] font-medium text-[var(--text-muted)]">
                            Publicado em {formatPublishedDate(item.updatedAt)}
                          </p>
                        </div>
                      </div>

                      {recommended ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-400">
                          <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                          Recomenda
                        </span>
                      ) : notRecommended ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1 text-[11px] font-bold text-rose-300">
                          Não recomenda
                        </span>
                      ) : null}
                    </div>

                    {/* Corpo: Capa destacada à esquerda + Nome, Status, Nota e Avaliação na lateral */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
                      <Link
                        href={href}
                        className="group relative aspect-[2/3] w-32 shrink-0 self-center overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] shadow-lg sm:w-36 sm:self-start"
                      >
                        {item.posterSnapshot ? (
                          <img
                            src={item.posterSnapshot}
                            alt={item.titleSnapshot}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                            <MediaIcon type={item.mediaType} className="h-8 w-8" />
                          </div>
                        )}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col gap-3">
                        {/* Nome da obra + Tipo */}
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-secondary)]">
                            <MediaIcon type={item.mediaType} className="h-3 w-3" />
                            {getMediaTypeLabel(item.mediaType)}
                          </span>
                          <Link
                            href={href}
                            className="block font-display text-lg font-extrabold leading-tight text-[var(--text-primary)] transition hover:text-[var(--accent-primary-text)] sm:text-xl"
                          >
                            {item.titleSnapshot}
                          </Link>
                        </div>

                        {/* Status + Nota + Favorito */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary-text)]">
                            {getStatusLabel(item.mediaType, item.status)}
                          </span>

                          {item.rating !== null ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 font-mono text-xs font-extrabold tabular-nums text-amber-300">
                              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`h-3 w-3 ${
                                      s <= filledStars
                                        ? "fill-amber-400 text-amber-400"
                                        : "text-amber-400/30"
                                    }`}
                                  />
                                ))}
                              </span>
                              <span>{item.rating.toFixed(1)} / 5</span>
                            </span>
                          ) : null}

                          {item.isFavorite ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300">
                              <Heart
                                className="h-3 w-3 fill-rose-400 text-rose-400"
                                aria-hidden="true"
                              />
                              Favorito
                            </span>
                          ) : null}
                        </div>

                        {/* Avaliação / Review da pessoa */}
                        {item.review ? (
                          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5">
                            <p className="text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                              &ldquo;{item.review}&rdquo;
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs italic text-[var(--text-muted)]">
                            Sem comentário escrito — apenas registro e avaliação.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Rodapé: Reações */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: "helpful", label: "Útil", icon: ThumbsUp },
                            { id: "funny", label: "Engraçado", icon: Laugh },
                            { id: "insightful", label: "Genial", icon: Lightbulb },
                          ] as const
                        ).map((btn) => {
                          const active = item.viewerReactions.includes(btn.id);
                          const count = item.reactions[btn.id];
                          const Icon = btn.icon;
                          return (
                            <button
                              key={btn.id}
                              type="button"
                              disabled={busyReactionKey !== null}
                              onClick={() => void handleReaction(item.id, btn.id)}
                              aria-pressed={active}
                              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition cursor-pointer ${
                                active
                                  ? "border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                                  : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <Icon className="h-3 w-3" aria-hidden="true" />
                              <span>{btn.label}</span>
                              {count > 0 ? (
                                <span className="font-mono tabular-nums">{count}</span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>

                      <Link
                        href={href}
                        className="text-xs font-bold text-[var(--accent-primary-text)] hover:underline"
                      >
                        Ver obra →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* ABA 2: LIGA & RANKING (Duolingo + Conquistas Steam) */}
      {activeTab === "league" ? (
        <section className="space-y-6">
          {/* Pódio Top 3 */}
          {data.leaderboard.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {data.leaderboard.slice(0, 3).map((member, index) => {
                const rank = index + 1;
                const podiumStyle =
                  rank === 1
                    ? "shimmer-amber border-amber-400/35"
                    : rank === 2
                      ? "shimmer-blue border-slate-400/35"
                      : "shimmer-purple border-orange-400/30";
                const crownColor =
                  rank === 1
                    ? "text-amber-400"
                    : rank === 2
                      ? "text-slate-300"
                      : "text-orange-400";

                return (
                  <div
                    key={member.id}
                    className={`media-card shimmer-top ${podiumStyle} flex flex-col justify-between gap-4 rounded-3xl p-5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-extrabold text-white shadow-md"
                          style={{ backgroundColor: member.avatarColor }}
                        >
                          {member.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-extrabold text-[var(--text-primary)]">
                            {member.name}
                          </p>
                          <p
                            className="text-xs font-bold"
                            style={{ color: member.league.color }}
                          >
                            {member.league.name}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-sm font-extrabold ${crownColor}`}
                      >
                        <Crown className="h-4 w-4" aria-hidden="true" />#{rank}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5 text-center">
                      <div>
                        <p className="font-mono text-sm font-extrabold tabular-nums text-[var(--accent-primary-text)]">
                          {member.xp}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          XP
                        </p>
                      </div>
                      <div>
                        <p className="inline-flex items-center justify-center gap-0.5 font-mono text-sm font-extrabold tabular-nums text-amber-400">
                          <Flame className="h-3.5 w-3.5 fill-amber-400" />
                          {member.streakDays}d
                        </p>
                        <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Ofensiva
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-sm font-extrabold tabular-nums text-[var(--text-primary)]">
                          {member.totalLogs}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Logs
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            {/* Tabela da Liga */}
            <div className="media-card shimmer-top shimmer-blue rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                    Ranking da Comunidade
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  +15 XP log · +10 XP nota · +25 XP review
                </span>
              </div>

              {data.leaderboard.length === 0 ? (
                <p className="mt-4 text-xs text-[var(--text-muted)]">
                  Nenhum membro pontuou ainda.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                  {data.leaderboard.map((member, index) => {
                    const isViewer = viewer?.id === member.id;
                    return (
                      <li
                        key={member.id}
                        className={`flex items-center justify-between gap-3 py-3 ${
                          isViewer
                            ? "-mx-3 rounded-2xl bg-[var(--accent-primary-soft)]/50 px-3"
                            : ""
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-6 shrink-0 text-center font-mono text-xs font-extrabold tabular-nums text-[var(--text-muted)]">
                            #{index + 1}
                          </span>
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold text-white"
                            style={{ backgroundColor: member.avatarColor }}
                          >
                            {member.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                                {member.name}
                              </p>
                              {isViewer ? (
                                <span className="rounded-full bg-[#0066FF] px-2 py-0.5 text-[10px] font-bold text-white">
                                  Você
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              <span style={{ color: member.league.color }} className="font-bold">
                                {member.league.name}
                              </span>{" "}
                              · {member.totalLogs} logs · {member.reviewsCount} reviews
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          {member.streakDays > 0 ? (
                            <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold tabular-nums text-amber-400">
                              <Flame className="h-3.5 w-3.5 fill-amber-400" />
                              {member.streakDays}d
                            </span>
                          ) : null}
                          <span className="rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-2.5 py-1 font-mono text-xs font-extrabold tabular-nums text-[var(--accent-primary-text)]">
                            {member.xp} XP
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Conquistas (Steam + Duolingo Badges) */}
            <div className="media-card shimmer-top shimmer-amber rounded-3xl p-5">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                  Conquistas
                </h2>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {viewer
                  ? `${unlockedBadgesCount} de ${viewer.badges.length} desbloqueadas`
                  : "Entre na sua conta para acompanhar suas conquistas."}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5">
                {(viewer?.badges ?? data.leaderboard[0]?.badges ?? []).map((badge) => (
                  <div
                    key={badge.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                      viewer && badge.unlocked
                        ? "border-amber-400/40 bg-amber-500/10"
                        : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 opacity-70"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {badge.label}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {badge.description}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        viewer && badge.unlocked
                          ? "bg-amber-400/20 text-amber-300"
                          : "bg-[var(--surface-card)] text-[var(--text-muted)]"
                      }`}
                    >
                      {viewer && badge.unlocked ? "Desbloqueada" : "Bloqueada"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ABA 3: TOP DA COMUNIDADE */}
      {activeTab === "top" ? (
        <section className="space-y-4">
          {data.topMedia.length === 0 ? (
            <div className="media-card rounded-3xl p-8 text-center">
              <p className="font-display text-base font-bold text-[var(--text-primary)]">
                Nenhuma obra avaliada pela comunidade ainda
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Dê notas de 0.5 a 5.0 estrelas para inaugurar o ranking da comunidade!
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.topMedia.map((item, idx) => (
                <Link
                  key={`${item.mediaType}:${item.externalId}`}
                  href={getMediaHref(item.mediaType, item.externalId)}
                  className="media-card media-card-interactive shimmer-top shimmer-emerald flex gap-3.5 rounded-3xl p-4"
                >
                  <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
                    {item.posterUrl ? (
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                        <MediaIcon type={item.mediaType} className="h-6 w-6" />
                      </div>
                    )}
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-black/85 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white">
                      #{idx + 1}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-bold text-[var(--text-muted)]">
                        {getMediaTypeLabel(item.mediaType)}
                      </p>
                      <h3 className="font-display line-clamp-2 text-base font-extrabold leading-snug text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums text-amber-300">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {item.communityRating10.toFixed(1)} / 10
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                          ({item.communityVotes}{" "}
                          {item.communityVotes === 1 ? "voto" : "votos"})
                        </span>
                      </div>

                      {item.consensus ? (
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getConsensusBadgeClass(
                            item.consensus
                          )}`}
                        >
                          {item.consensus.label} · {item.consensus.positivePct}%
                        </span>
                      ) : null}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* ABA 4: LISTAS PÚBLICAS (Letterboxd) */}
      {activeTab === "lists" ? (
        <section className="space-y-4">
          {data.publicLists.length === 0 ? (
            <div className="media-card rounded-3xl p-8 text-center">
              <p className="font-display text-base font-bold text-[var(--text-primary)]">
                Nenhuma lista pública com itens ainda
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Crie uma lista no seu Diário e adicione filmes, séries, jogos ou livros para compartilhar aqui.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.publicLists.map((list) => (
                <div
                  key={list.id}
                  className="media-card shimmer-top shimmer-purple flex flex-col justify-between gap-4 rounded-3xl p-4"
                >
                  <div className="space-y-3">
                    {/* Faixa de posters estilo Letterboxd */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {list.previewItems.map((it) => (
                        <Link
                          key={`${it.mediaType}:${it.externalId}`}
                          href={getMediaHref(it.mediaType, it.externalId)}
                          title={it.titleSnapshot}
                          className="aspect-[2/3] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                        >
                          {it.posterSnapshot ? (
                            <img
                              src={it.posterSnapshot}
                              alt={it.titleSnapshot}
                              className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] font-bold text-[var(--text-muted)]">
                              {it.titleSnapshot}
                            </div>
                          )}
                        </Link>
                      ))}
                    </div>

                    <div>
                      <h3 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                        {list.title}
                      </h3>
                      {list.description ? (
                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-muted)]">
                          {list.description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-extrabold text-white"
                        style={{ backgroundColor: list.author.avatarColor }}
                      >
                        {list.author.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        {list.author.name}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-bold tabular-nums text-[var(--text-muted)]">
                      {list.itemsCount} {list.itemsCount === 1 ? "item" : "itens"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}
