"use client";

import { memo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Film,
  Gamepad2,
  Heart,
  Loader2,
  Plus,
  Sparkles,
  Star,
  Tv,
  User,
  X,
  XCircle,
} from "lucide-react";
import { getUserLogKey, useApp } from "@/components/app-providers";
import {
  getMediaTypeLabel,
  getStatusLabel,
  type LogStatus,
  type UnifiedMediaItem,
} from "@/lib/types";

const QUICK_RATINGS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

export const MediaCard = memo(function MediaCard({
  item,
  priority = false,
}: {
  item: UnifiedMediaItem;
  priority?: boolean;
}) {
  const { user, userLogs, upsertUserLog, removeUserLog, toast } = useApp();
  const userLog = userLogs[getUserLogKey(item.mediaType, item.externalId)];
  const [imgError, setImgError] = useState(false);
  const [busyAction, setBusyAction] = useState<"backlog" | "fav" | "modal" | "progress" | null>(null);
  const [justIncremented, setJustIncremented] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState<LogStatus>("completed");
  const [draftRating, setDraftRating] = useState<number | null>(null);
  const [draftFavorite, setDraftFavorite] = useState(false);

  const supportsProgress =
    item.mediaType === "tv" || item.mediaType === "anime" || item.mediaType === "book";
  const currentProgress = userLog?.progressCurrent ?? 0;
  const totalProgress = userLog?.progressTotal ?? null;
  const showProgressBar =
    Boolean(userLog) &&
    supportsProgress &&
    (userLog?.status === "in_progress" || currentProgress > 0);

  async function handleQuickProgressPlusOne(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !userLog || busyAction === "progress") return;

    const prevVal = userLog.progressCurrent ?? 0;
    const nextVal = prevVal + 1;
    const nextStatus: LogStatus =
      totalProgress && nextVal >= totalProgress ? "completed" : userLog.status;

    setBusyAction("progress");
    setJustIncremented(true);
    window.setTimeout(() => setJustIncremented(false), 900);

    // Optimistic update
    upsertUserLog(item.mediaType, item.externalId, {
      ...userLog,
      mediaType: item.mediaType,
      externalId: item.externalId,
      titleSnapshot: item.title,
      posterSnapshot: item.posterUrl,
      status: nextStatus,
      progressCurrent: nextVal,
      progressTotal: totalProgress,
      updatedAt: new Date().toISOString(),
    });

    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: item.mediaType,
          externalId: item.externalId,
          titleSnapshot: item.title,
          posterSnapshot: item.posterUrl,
          status: nextStatus,
          rating: userLog.rating ?? null,
          review: userLog.review ?? null,
          isFavorite: userLog.isFavorite ?? false,
          progressCurrent: nextVal,
          progressTotal: totalProgress,
        }),
      });
      if (!res.ok) {
        // Revert optimistic update
        upsertUserLog(item.mediaType, item.externalId, userLog);
        toast("Não foi possível atualizar o progresso.", "error");
        return;
      }
      const unit = item.mediaType === "book" ? "Pág" : "Ep";
      toast(
        `${item.title}: ${unit} ${nextVal}${totalProgress ? `/${totalProgress}` : ""}`,
        "success"
      );
    } catch {
      upsertUserLog(item.mediaType, item.externalId, userLog);
      toast("Não foi possível atualizar o progresso.", "error");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleQuickBacklog(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user || busyAction) return;
    setBusyAction("backlog");
    try {
      if (
        userLog?.id &&
        userLog.status === "backlog" &&
        userLog.rating === null &&
        !userLog.isFavorite &&
        !userLog.review
      ) {
        const res = await fetch(`/api/logs/${userLog.id}`, { method: "DELETE" });
        if (res.ok) {
          removeUserLog(item.mediaType, item.externalId);
          toast(`Removido de ${getStatusLabel(item.mediaType, "backlog")}`, "info");
        }
        return;
      }

      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: item.mediaType,
          externalId: item.externalId,
          titleSnapshot: item.title,
          posterSnapshot: item.posterUrl,
          status: "backlog",
          rating: userLog?.rating ?? null,
          review: userLog?.review ?? null,
          isFavorite: userLog?.isFavorite ?? false,
        }),
      });
      const json = (await res.json()) as {
        log?: {
          id: string;
          status: "completed" | "in_progress" | "backlog" | "dropped";
          rating: number | null;
          review: string | null;
          isFavorite: boolean;
        };
      };
      if (res.ok && json.log) {
        upsertUserLog(item.mediaType, item.externalId, {
          id: json.log.id,
          mediaType: item.mediaType,
          externalId: item.externalId,
          titleSnapshot: item.title,
          posterSnapshot: item.posterUrl,
          status: json.log.status,
          rating: json.log.rating,
          review: json.log.review,
          isFavorite: json.log.isFavorite,
          progressCurrent: userLog?.progressCurrent ?? 0,
          progressTotal: userLog?.progressTotal ?? null,
          updatedAt: new Date().toISOString(),
        });
        toast(`Salvo em "${getStatusLabel(item.mediaType, "backlog")}"!`);
      }
    } catch {
      toast("Não foi possível atualizar o status.", "error");
    } finally {
      setBusyAction(null);
    }
  }

  function openQuickModal(e: React.MouseEvent, mode: "seen" | "fav") {
    e.preventDefault();
    e.stopPropagation();
    if (!user || busyAction) return;
    if (mode === "seen") {
      setDraftStatus(userLog?.status && userLog.status !== "backlog" ? userLog.status : "completed");
      setDraftRating(userLog?.rating ?? null);
      setDraftFavorite(userLog?.isFavorite ?? false);
    } else {
      // Favoritar nunca joga automaticamente para "Quero Ver" — padrão é concluído (Assistido/Jogado/Lido)
      setDraftStatus(userLog?.status && userLog.status !== "backlog" ? userLog.status : "completed");
      setDraftRating(userLog?.rating ?? null);
      setDraftFavorite(true);
    }
    setQuickOpen(true);
  }

  async function handleSaveQuickModal(e: React.FormEvent) {
    e.preventDefault();
    if (!user || busyAction) return;
    setBusyAction("modal");
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: item.mediaType,
          externalId: item.externalId,
          titleSnapshot: item.title,
          posterSnapshot: item.posterUrl,
          status: draftStatus,
          rating: draftRating,
          review: userLog?.review ?? null,
          isFavorite: draftFavorite,
        }),
      });
      const json = (await res.json()) as {
        log?: {
          id: string;
          status: LogStatus;
          rating: number | null;
          review: string | null;
          isFavorite: boolean;
        };
      };
      if (res.ok && json.log) {
        upsertUserLog(item.mediaType, item.externalId, {
          id: json.log.id,
          mediaType: item.mediaType,
          externalId: item.externalId,
          titleSnapshot: item.title,
          posterSnapshot: item.posterUrl,
          status: json.log.status,
          rating: json.log.rating,
          review: json.log.review,
          isFavorite: json.log.isFavorite,
          progressCurrent: userLog?.progressCurrent ?? 0,
          progressTotal: userLog?.progressTotal ?? null,
          updatedAt: new Date().toISOString(),
        });
        toast(
          `${getStatusLabel(item.mediaType, json.log.status)}${
            json.log.rating !== null ? ` · ★ ${json.log.rating.toFixed(1)}` : ""
          } salvo!`
        );
        setQuickOpen(false);
      }
    } catch {
      toast("Não foi possível salvar no diário.", "error");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleQuickFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user || busyAction) return;

    // Para filmes, séries, jogos e livros: se ainda não é favorito, abre o popup rápido de avaliação + status
    if (item.mediaType !== "person" && !(userLog?.isFavorite ?? false)) {
      openQuickModal(e, "fav");
      return;
    }

    setBusyAction("fav");
    try {
      const nextFav = !(userLog?.isFavorite ?? false);
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: item.mediaType,
          externalId: item.externalId,
          titleSnapshot: item.title,
          posterSnapshot: item.posterUrl,
          status: userLog?.status ?? "completed",
          rating: userLog?.rating ?? null,
          review: userLog?.review ?? null,
          isFavorite: nextFav,
        }),
      });
      const json = (await res.json()) as {
        log?: {
          id: string;
          status: "completed" | "in_progress" | "backlog" | "dropped";
          rating: number | null;
          review: string | null;
          isFavorite: boolean;
        };
      };
      if (res.ok && json.log) {
        upsertUserLog(item.mediaType, item.externalId, {
          id: json.log.id,
          mediaType: item.mediaType,
          externalId: item.externalId,
          titleSnapshot: item.title,
          posterSnapshot: item.posterUrl,
          status: json.log.status,
          rating: json.log.rating,
          review: json.log.review,
          isFavorite: json.log.isFavorite,
          progressCurrent: userLog?.progressCurrent ?? 0,
          progressTotal: userLog?.progressTotal ?? null,
          updatedAt: new Date().toISOString(),
        });
        toast(nextFav ? "Adicionado aos favoritos!" : "Removido dos favoritos.", nextFav ? "success" : "info");
      }
    } catch {
      toast("Não foi possível atualizar favorito.", "error");
    } finally {
      setBusyAction(null);
    }
  }

  const href =
    item.mediaType === "person"
      ? `/person/${item.externalId}`
      : `/media/${item.mediaType}/${item.externalId}`;

  const TypeIcon =
    item.mediaType === "movie"
      ? Film
      : item.mediaType === "tv"
        ? Tv
        : item.mediaType === "anime"
          ? Sparkles
          : item.mediaType === "game"
            ? Gamepad2
            : item.mediaType === "book"
              ? BookOpen
              : User;

  const shimmerClass =
    item.mediaType === "movie"
      ? "shimmer-blue"
      : item.mediaType === "tv"
        ? "shimmer-purple"
        : item.mediaType === "game"
          ? "shimmer-emerald"
          : item.mediaType === "book"
            ? "shimmer-amber"
            : "shimmer-cyan";

  const badgeToneClass =
    item.mediaType === "movie"
      ? "border-sky-400/35 text-sky-200"
      : item.mediaType === "tv"
        ? "border-purple-400/35 text-purple-200"
        : item.mediaType === "game"
          ? "border-emerald-400/35 text-emerald-200"
          : item.mediaType === "book"
            ? "border-amber-400/40 text-amber-200"
            : "border-cyan-400/35 text-cyan-200";

  const statusMeta = userLog
    ? item.mediaType === "person"
      ? {
          label: userLog.isFavorite ? "Favorito" : "No diário",
          icon: userLog.isFavorite ? Heart : CheckCircle2,
          pillClass:
            "border-fuchsia-400/45 bg-purple-950/85 text-fuchsia-200",
          ringClass: "ring-1 ring-fuchsia-400/40",
        }
      : userLog.status === "completed"
        ? {
            label: getStatusLabel(item.mediaType, "completed"),
            icon: CheckCircle2,
            pillClass:
              "border-emerald-400/50 bg-emerald-950/85 text-emerald-200",
            ringClass: "ring-1 ring-emerald-400/40",
          }
        : userLog.status === "in_progress"
          ? {
              label: getStatusLabel(item.mediaType, "in_progress"),
              icon: Clock,
              pillClass:
                "border-sky-400/50 bg-blue-950/85 text-sky-200",
              ringClass: "ring-1 ring-sky-400/40",
            }
          : userLog.status === "backlog"
            ? {
                label: getStatusLabel(item.mediaType, "backlog"),
                icon: Bookmark,
                pillClass:
                  "border-amber-400/50 bg-amber-950/85 text-amber-200",
                ringClass: "ring-1 ring-amber-400/35",
              }
            : {
                label: getStatusLabel(item.mediaType, "dropped"),
                icon: XCircle,
                pillClass:
                  "border-rose-400/45 bg-rose-950/85 text-rose-200",
                ringClass: "ring-1 ring-rose-400/35",
              }
    : null;

  const StatusIcon = statusMeta?.icon;

  return (
    <>
    <Link
      href={href}
      className={`media-card media-card-interactive shimmer-top ${shimmerClass} ${
        statusMeta ? statusMeta.ringClass : ""
      } group flex flex-col overflow-hidden rounded-[22px] [content-visibility:auto] [contain-intrinsic-size:240px_390px]`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--surface-subtle)]">
        {item.posterUrl && !imgError ? (
          <img
            src={item.posterUrl}
            alt={item.title}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <TypeIcon className="h-10 w-10 opacity-40" aria-hidden="true" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/12" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />

        {item.rating !== null ? (
          <span
            title={
              item.communityVotes && item.communityVotes > 0
                ? `Nota ponderada (${item.communityVotes} ${
                    item.communityVotes === 1 ? "voto" : "votos"
                  } da comunidade + API)`
                : "Nota da API"
            }
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-[#FFB74A]/45 bg-black/85 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#FFB74A] shadow-md"
          >
            <Star
              className="h-3 w-3 fill-[#FFB74A] text-[#FFB74A]"
              aria-hidden="true"
            />
            {item.rating.toFixed(1)}
          </span>
        ) : null}

        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border bg-black/85 px-2.5 py-0.5 text-xs font-bold ${badgeToneClass}`}
        >
          <TypeIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="max-w-[90px] truncate">
            {item.subtitle || getMediaTypeLabel(item.mediaType)}
          </span>
        </span>

        {/* Ações rápidas (Olhinho Já Vi / Quero Ver / Favorito) */}
        {user ? (
          <div className="absolute top-11 right-2.5 flex flex-col gap-1.5 opacity-95 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            {item.mediaType !== "person" ? (
              <>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={(e) => openQuickModal(e, "seen")}
                  aria-label={getStatusLabel(item.mediaType, "completed")}
                  title={`Marcar como ${getStatusLabel(item.mediaType, "completed")} e avaliar`}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border transition cursor-pointer ${
                    userLog?.status === "completed"
                      ? "border-emerald-400/75 bg-emerald-500 text-white shadow-md"
                      : "border-white/20 bg-black/80 text-white/90 hover:border-emerald-400/60 hover:bg-emerald-500/40 hover:text-emerald-200"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleQuickBacklog}
                  aria-label={getStatusLabel(item.mediaType, "backlog")}
                  title={getStatusLabel(item.mediaType, "backlog")}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border transition cursor-pointer ${
                    userLog?.status === "backlog"
                      ? "border-amber-400/70 bg-amber-500 text-white shadow-md"
                      : "border-white/20 bg-black/80 text-white/90 hover:border-amber-400/60 hover:bg-amber-500/40 hover:text-amber-200"
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${userLog?.status === "backlog" ? "fill-current" : ""}`}
                  />
                </button>
              </>
            ) : null}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleQuickFavorite}
              aria-label={userLog?.isFavorite ? "Remover dos favoritos" : "Favoritar"}
              title={userLog?.isFavorite ? "Remover dos favoritos" : "Favoritar e avaliar"}
              className={`flex h-7 w-7 items-center justify-center rounded-full border transition cursor-pointer ${
                userLog?.isFavorite
                  ? "border-rose-400/75 bg-rose-500 text-white shadow-md"
                  : "border-white/20 bg-black/80 text-white/90 hover:border-rose-400/60 hover:bg-rose-500/40 hover:text-rose-200"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${userLog?.isFavorite ? "fill-current" : ""}`} />
            </button>
          </div>
        ) : null}

        {/* Sinalização pessoal do diário (status, sua nota e favorito) */}
        {userLog && statusMeta && StatusIcon ? (
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1">
            <span
              className={`inline-flex min-w-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold shadow-md ${statusMeta.pillClass}`}
            >
              <StatusIcon
                className={`h-3 w-3 shrink-0 ${
                  item.mediaType === "person" && userLog.isFavorite ? "fill-current" : ""
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{statusMeta.label}</span>
            </span>

            {(userLog.rating !== null || (userLog.isFavorite && item.mediaType !== "person")) ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-black/85 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-white shadow-md">
                {userLog.rating !== null ? (
                  <span className="inline-flex items-center gap-0.5 text-[#FFB74A]">
                    <Star className="h-3 w-3 fill-[#FFB74A] text-[#FFB74A]" aria-hidden="true" />
                    {userLog.rating.toFixed(1)}
                  </span>
                ) : null}
                {userLog.isFavorite && item.mediaType !== "person" ? (
                  <Heart
                    className="h-3 w-3 fill-rose-400 text-rose-400"
                    aria-label="Favorito"
                  />
                ) : null}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <div>
          <h3 className="font-display line-clamp-2 text-sm font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary-text)]">
            {item.title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
            {item.year ? <span className="font-mono tabular-nums">{item.year}</span> : null}
            {item.genres[0] ? (
              <>
                {item.year ? <span aria-hidden="true">·</span> : null}
                <span className="truncate">{item.genres[0]}</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Barra de Progresso + Botão Tátil +1 para Séries, Animes e Livros */}
        {showProgressBar ? (
          <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-secondary)]">
                {item.mediaType === "book" ? "Pág" : "Ep"} {currentProgress}
                {totalProgress ? `/${totalProgress}` : ""}
              </span>
              <button
                type="button"
                onClick={(e) => void handleQuickProgressPlusOne(e)}
                disabled={busyAction === "progress"}
                aria-label={`Avançar +1 ${item.mediaType === "book" ? "página" : "episódio"}`}
                className={`inline-flex h-6 items-center gap-0.5 rounded-full border px-2 font-mono text-xs font-bold tabular-nums transition-all cursor-pointer active:scale-95 ${
                  justIncremented
                    ? "animate-tactile-pop border-[#22C55E]/70 bg-[#22C55E]/20 text-[#22C55E]"
                    : "border-[#0066FF]/45 bg-[#0066FF]/15 text-[var(--accent-primary-text)] hover:border-[#0066FF] hover:bg-[#0066FF] hover:text-white"
                }`}
              >
                {justIncremented ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Plus className="h-3 w-3" aria-hidden="true" />
                )}
                <span>1</span>
              </button>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ease-out ${
                  totalProgress && currentProgress >= totalProgress
                    ? "bg-[#22C55E]"
                    : "bg-[#0066FF]"
                }`}
                style={{
                  width: `${
                    totalProgress
                      ? Math.min(100, Math.round((currentProgress / totalProgress) * 100))
                      : Math.min(100, Math.max(12, currentProgress * 8))
                  }%`,
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </Link>

    {quickOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Avaliar ${item.title}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => setQuickOpen(false)}
          >
            <form
              onSubmit={(e) => void handleSaveQuickModal(e)}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary-text)]">
                    Registro rápido
                  </p>
                  <h3 className="truncate font-display text-base font-extrabold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickOpen(false)}
                  aria-label="Fechar"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-5">
                {/* Status */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[var(--text-muted)] uppercase">
                    Status
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["completed", "in_progress", "backlog", "dropped"] as const).map((st) => {
                      const active = draftStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setDraftStatus(st)}
                          className={`h-9 rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                            active
                              ? "border-[#0066FF] bg-[#0066FF] text-white shadow-[0_4px_14px_-4px_rgba(0,102,255,0.6)]"
                              : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {getStatusLabel(item.mediaType, st)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Avaliação 0.5 a 5.0 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-muted)] uppercase">
                      Sua nota
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraftRating(null)}
                      className="font-mono text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer"
                    >
                      {draftRating !== null ? `★ ${draftRating.toFixed(1)} (limpar)` : "Sem nota"}
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {QUICK_RATINGS.map((val) => {
                      const active = draftRating === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setDraftRating(active ? null : val)}
                          className={`inline-flex h-8 items-center justify-center gap-0.5 rounded-full border font-mono text-xs font-bold tabular-nums transition cursor-pointer ${
                            active
                              ? "border-[#FFB74A] bg-[#FFB74A]/20 text-[#FFB74A]"
                              : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:border-[#FFB74A]/50 hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <Star
                            className={`h-3 w-3 ${active ? "fill-[#FFB74A] text-[#FFB74A]" : ""}`}
                          />
                          {val.toFixed(1)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Favoritar toggle */}
                <button
                  type="button"
                  onClick={() => setDraftFavorite((v) => !v)}
                  className={`flex h-10 w-full items-center justify-center gap-2 rounded-full border text-xs font-bold transition cursor-pointer ${
                    draftFavorite
                      ? "border-rose-400/60 bg-rose-500/15 text-rose-300"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${draftFavorite ? "fill-rose-400 text-rose-400" : ""}`} />
                  {draftFavorite ? "Marcado como Favorito" : "Marcar como Favorito"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setQuickOpen(false)}
                  className="h-10 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--surface-card)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busyAction === "modal"}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#0066FF] text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.55)] transition hover:bg-[#1a75ff] disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === "modal" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Salvar
                </button>
              </div>
            </form>
          </div>,
          document.body
        )
      : null}
    </>
  );
});
