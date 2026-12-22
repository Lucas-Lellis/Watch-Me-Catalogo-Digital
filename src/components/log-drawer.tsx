"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Heart, ListPlus, LogIn, Save, Star } from "lucide-react";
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

const RATING_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;
const STATUS_OPTIONS: LogStatus[] = ["completed", "in_progress", "backlog", "dropped"];

export function LogDrawer({
  mediaType,
  externalId,
  titleSnapshot,
  posterSnapshot,
}: LogDrawerProps) {
  const { user, toast } = useApp();
  const [status, setStatus] = useState<LogStatus>("completed");
  const [rating, setRating] = useState<number | null>(null);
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
      setSavedOnce(true);
      toast("Salvo no seu diário!", "success");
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
      <section className="media-card shimmer-top shimmer-purple rounded-2xl p-5">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          Seu Diário & Avaliação
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Entre na sua conta para avaliar de 0.5 a 5.0 estrelas, marcar como favorito e adicionar às suas listas.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 text-xs font-bold text-white shadow-[0_6px_16px_-4px_rgba(37,99,235,0.5)] transition hover:brightness-110"
        >
          <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
          Entrar para registrar
        </Link>
      </section>
    );
  }

  return (
    <section className="media-card shimmer-top shimmer-purple rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          {savedOnce ? "No seu Diário" : "Registrar no Diário"}
        </h2>
        <button
          type="button"
          onClick={() => setIsFavorite((prev) => !prev)}
          aria-pressed={isFavorite}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer ${
            isFavorite
              ? "border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft)] text-[var(--accent-purple-text)]"
              : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${isFavorite ? "fill-current" : ""}`}
            aria-hidden="true"
          />
          {isFavorite ? "Favorito" : "Favoritar"}
        </button>
      </div>

      <form onSubmit={handleSave} className="mt-4 space-y-4">
        {mediaType !== "person" ? (
          <>
            {/* Status */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--text-muted)]">Status</p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {STATUS_OPTIONS.map((st) => {
                  const active = status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatus(st)}
                      className={`h-9 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        active
                          ? "border-transparent bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {getStatusLabel(mediaType, st)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nota 0.5 a 5.0 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  Sua nota (0.5 a 5.0 ★)
                </p>
                <span className="font-mono text-xs font-bold tabular-nums text-[var(--status-success-text)]">
                  {rating !== null ? `${rating.toFixed(1)} / 5.0` : "Sem nota"}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RATING_STEPS.map((val) => {
                  const active = rating === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRating(active ? null : val)}
                      className={`inline-flex h-8 min-w-[44px] items-center justify-center gap-0.5 rounded-lg border font-mono text-xs font-bold tabular-nums transition cursor-pointer ${
                        active
                          ? "border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Star className={`h-3 w-3 ${active ? "fill-current" : ""}`} />
                      {val.toFixed(1)}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : null}

        {/* Review */}
        <div className="space-y-1.5">
          <label htmlFor="media-review" className="text-xs font-semibold text-[var(--text-muted)]">
            Review curta (opcional)
          </label>
          <textarea
            id="media-review"
            rows={2}
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="O que você achou?"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#10B981] to-[#059669] px-5 text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_18px_-4px_rgba(5,150,105,0.5)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
        >
          {savedOnce ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saving ? "Salvando..." : savedOnce ? "Atualizar no Diário" : "Salvar no Diário"}
        </button>
      </form>

      {/* Adicionar a lista */}
      {lists.length > 0 ? (
        <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
          <select
            value={selectedListId}
            onChange={(e) => setSelectedListId(e.target.value)}
            aria-label="Selecionar lista"
            className="h-10 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--text-primary)]"
          >
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void handleAddToList()}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft)] px-3.5 text-xs font-bold text-[var(--accent-purple-text)] transition hover:brightness-110 cursor-pointer"
          >
            <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Na lista
          </button>
        </div>
      ) : null}
    </section>
  );
}
