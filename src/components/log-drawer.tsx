"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  ListPlus,
  LogIn,
  Save,
  Star,
  X,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import {
  getStatusLabel,
  type ListDto,
  type LogStatus,
  type MediaLogDto,
  type MediaType,
} from "@/lib/types";

interface LogDrawerProps {
  mediaType: MediaType;
  externalId: string;
  titleSnapshot: string;
  posterSnapshot: string | null;
}

const STATUS_META: Array<{
  id: LogStatus;
  icon: typeof CheckCircle2;
  activeClass: string;
}> = [
  {
    id: "completed",
    icon: CheckCircle2,
    activeClass:
      "border-emerald-400/55 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_-4px_rgba(16,185,129,0.45)]",
  },
  {
    id: "in_progress",
    icon: Clock,
    activeClass:
      "border-sky-400/55 bg-sky-500/20 text-sky-200 shadow-[0_0_16px_-4px_rgba(56,189,248,0.45)]",
  },
  {
    id: "backlog",
    icon: Bookmark,
    activeClass:
      "border-amber-400/55 bg-amber-500/20 text-amber-200 shadow-[0_0_16px_-4px_rgba(245,158,11,0.45)]",
  },
  {
    id: "dropped",
    icon: XCircle,
    activeClass:
      "border-rose-400/55 bg-rose-500/20 text-rose-200 shadow-[0_0_16px_-4px_rgba(244,63,94,0.4)]",
  },
];

export function LogDrawer({
  mediaType,
  externalId,
  titleSnapshot,
  posterSnapshot,
}: LogDrawerProps) {
  const { user, toast, upsertUserLog } = useApp();
  const [status, setStatus] = useState<LogStatus>("completed");
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [review, setReview] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);
  const [lists, setLists] = useState<ListDto[]>([]);
  const [selectedListId, setSelectedListId] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;

    fetch(`/api/logs?mediaType=${mediaType}&externalId=${encodeURIComponent(externalId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { log: MediaLogDto | null } | null) => {
        if (!active || !data?.log) return;
        setStatus(data.log.status);
        setRating(data.log.rating);
        setReview(data.log.review || "");
        setIsFavorite(data.log.isFavorite);
        setSavedOnce(true);
      })
      .catch(() => undefined);

    fetch("/api/lists")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { lists: ListDto[] } | null) => {
        if (!active || !data?.lists) return;
        setLists(data.lists);
        if (data.lists[0]) setSelectedListId(data.lists[0].id);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [user, mediaType, externalId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType,
          externalId,
          titleSnapshot,
          posterSnapshot,
          status,
          rating,
          review: review.trim() || null,
          isFavorite,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { detail?: string } | null;
        toast(err?.detail || "Não foi possível salvar no diário.", "error");
        return;
      }
      const json = (await res.json().catch(() => null)) as { log?: MediaLogDto } | null;
      setSavedOnce(true);
      upsertUserLog(mediaType, externalId, {
        id: json?.log?.id,
        mediaType,
        externalId,
        titleSnapshot,
        posterSnapshot,
        status,
        rating,
        review: review.trim() || null,
        isFavorite,
      });
      toast("Salvo no seu diário!", "success");
      window.dispatchEvent(new CustomEvent("watchme:log-updated"));
    } finally {
      setSaving(false);
    }
  }

  async function handleAddToList() {
    if (!selectedListId) return;
    const res = await fetch(`/api/lists/${selectedListId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mediaType,
        externalId,
        titleSnapshot,
        posterSnapshot,
      }),
    });
    if (res.ok) {
      toast("Adicionado à lista!", "success");
    } else {
      toast("Não foi possível adicionar à lista.", "error");
    }
  }

  if (!user) {
    return (
      <section className="media-card shimmer-top shimmer-purple rounded-3xl p-5">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          Seu Diário &amp; Avaliação
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Entre na sua conta para avaliar de 0.5 a 5.0 estrelas, marcar como favorito e adicionar às suas listas.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#0066FF] px-5 text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff]"
        >
          <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
          Entrar para registrar
        </Link>
      </section>
    );
  }

  const displayedRating = hoverRating ?? rating ?? 0;

  return (
    <section className="media-card shimmer-top shimmer-purple rounded-2xl p-5 lg:sticky lg:top-20">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3.5">
        <div>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            {savedOnce ? "No seu Diário" : "Registrar no Diário"}
          </h2>
          <p className="text-[11px] text-[var(--text-muted)]">
            {savedOnce ? "Registro sincronizado com sua conta" : "Salve status, nota e opinião"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsFavorite((prev) => !prev)}
          aria-pressed={isFavorite}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer ${
            isFavorite
              ? "border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200"
              : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:border-fuchsia-400/40 hover:text-[var(--text-primary)]"
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${isFavorite ? "fill-current" : ""}`}
            aria-hidden="true"
          />
          {isFavorite ? "Favorito" : "Favoritar"}
        </button>
      </div>

      <form onSubmit={handleSave} className="mt-4 space-y-5">
        {mediaType !== "person" ? (
          <>
            {/* Status em grid 2x2 simétrico e respirando */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Status
              </p>
              <div className="grid grid-cols-2 gap-2">
                {STATUS_META.map((st) => {
                  const active = status === st.id;
                  const StIcon = st.icon;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatus(st.id)}
                      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer ${
                        active
                          ? st.activeClass
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <StIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{getStatusLabel(mediaType, st.id)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Avaliação interativa por Estrelas (0.5 a 5.0) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Sua avaliação
                </p>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold tabular-nums text-[var(--status-success-text)]">
                    {displayedRating > 0 ? `${displayedRating.toFixed(1)} / 5.0` : "Sem nota"}
                  </span>
                  {rating !== null ? (
                    <button
                      type="button"
                      onClick={() => setRating(null)}
                      aria-label="Limpar nota"
                      className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2.5"
                onMouseLeave={() => setHoverRating(null)}
              >
                <div className="flex items-center gap-1" role="group" aria-label="Avaliar de 0.5 a 5 estrelas">
                  {[1, 2, 3, 4, 5].map((starIndex) => {
                    const halfVal = starIndex - 0.5;
                    const fullVal = starIndex;
                    const isFull = displayedRating >= fullVal;
                    const isHalf = !isFull && displayedRating >= halfVal;

                    return (
                      <div key={starIndex} className="relative h-8 w-8">
                        {/* Metade esquerda = .5 */}
                        <button
                          type="button"
                          aria-label={`Nota ${halfVal.toFixed(1)} estrelas`}
                          onMouseEnter={() => setHoverRating(halfVal)}
                          onClick={() => setRating(rating === halfVal ? null : halfVal)}
                          className="absolute inset-y-0 left-0 z-10 w-1/2 cursor-pointer"
                        />
                        {/* Metade direita = inteiro */}
                        <button
                          type="button"
                          aria-label={`Nota ${fullVal.toFixed(1)} estrelas`}
                          onMouseEnter={() => setHoverRating(fullVal)}
                          onClick={() => setRating(rating === fullVal ? null : fullVal)}
                          className="absolute inset-y-0 right-0 z-10 w-1/2 cursor-pointer"
                        />
                        {/* Estrela base */}
                        <Star
                          className={`h-8 w-8 transition-transform ${
                            isFull
                              ? "fill-amber-400 text-amber-400 scale-105"
                              : "text-[var(--border-strong)]"
                          }`}
                          aria-hidden="true"
                        />
                        {/* Meia estrela sobreposta */}
                        {isHalf ? (
                          <span className="pointer-events-none absolute inset-y-0 left-0 w-1/2 overflow-hidden">
                            <Star
                              className="h-8 w-8 fill-amber-400 text-amber-400"
                              aria-hidden="true"
                            />
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <span className="text-[11px] text-[var(--text-muted)]">
                  Toque ½ ou ★
                </span>
              </div>
            </div>
          </>
        ) : null}

        {/* Review */}
        <div className="space-y-1.5">
          <label
            htmlFor="media-review"
            className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]"
          >
            Review curta (opcional)
          </label>
          <textarea
            id="media-review"
            rows={3}
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="O que você achou?"
            className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0066FF] px-5 text-sm font-extrabold text-white shadow-[0_8px_22px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff] disabled:opacity-50 cursor-pointer"
        >
          {savedOnce ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saving ? "Salvando..." : savedOnce ? "Atualizar no Diário" : "Salvar no Diário"}
        </button>
      </form>

      {/* Adicionar a lista (pílulas Impact — zero <select> nativo) */}
      {lists.length > 0 ? (
        <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Selecionar lista">
            {lists.map((l) => {
              const active = selectedListId === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedListId(l.id)}
                  className={`h-8 rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "border-transparent bg-[#0066FF] text-white shadow-[0_4px_12px_-3px_rgba(0,102,255,0.55)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {l.title}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void handleAddToList()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-4 text-xs font-bold text-[var(--accent-primary-text)] transition hover:brightness-110 cursor-pointer"
          >
            <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Adicionar à lista selecionada
          </button>
        </div>
      ) : null}
    </section>
  );
}
