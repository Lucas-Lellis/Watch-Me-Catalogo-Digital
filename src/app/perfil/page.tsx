"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Heart,
  ListPlus,
  LogIn,
  LogOut,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import {
  getMediaTypeLabel,
  getStatusLabel,
  type ListDto,
  type MediaLogDto,
} from "@/lib/types";

export default function ProfilePage() {
  const { user, loadingUser, setUser, removeUserLog, toast } = useApp();
  const [logs, setLogs] = useState<MediaLogDto[]>([]);
  const [lists, setLists] = useState<ListDto[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [newListDesc, setNewListDesc] = useState("");
  const [creatingList, setCreatingList] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadProfileData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [logsRes, listsRes] = await Promise.all([
        fetch("/api/logs", { cache: "no-store" }),
        fetch("/api/lists", { cache: "no-store" }),
      ]);
      if (logsRes.ok) {
        const d = (await logsRes.json()) as { logs: MediaLogDto[] };
        setLogs(d.logs ?? []);
      }
      if (listsRes.ok) {
        const d = (await listsRes.json()) as { lists: ListDto[] };
        setLists(d.lists ?? []);
      }
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    void loadProfileData();
  }, [loadProfileData]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setConfirmLogout(false);
      setUser(null);
      setLogs([]);
      setLists([]);
      location.href = "/login";
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleCreateList(e: React.FormEvent) {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    setCreatingList(true);
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newListTitle.trim(),
          description: newListDesc.trim() || null,
        }),
      });
      if (res.ok) {
        setNewListTitle("");
        setNewListDesc("");
        toast("Lista criada!", "success");
        await loadProfileData();
      } else {
        toast("Não foi possível criar a lista.", "error");
      }
    } finally {
      setCreatingList(false);
    }
  }

  async function handleDeleteLog(id: string) {
    const target = logs.find((l) => l.id === id);
    const res = await fetch(`/api/logs/${id}`, { method: "DELETE" });
    if (res.ok) {
      setLogs((prev) => prev.filter((l) => l.id !== id));
      if (target) removeUserLog(target.mediaType, target.externalId);
      toast("Registro removido do diário.", "info");
    }
  }

  if (loadingUser) {
    return (
      <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="h-40 animate-pulse rounded-3xl bg-[var(--surface-subtle)]" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-lg px-4 pt-12 text-center">
        <div className="media-card shimmer-top shimmer-purple rounded-3xl p-8">
          <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Seu Diário & Listas
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Entre na sua conta para acompanhar filmes assistidos, jogos zerados, favoritos e criar listas personalizadas.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-6 text-sm font-bold text-white shadow-[0_6px_18px_-4px_rgba(37,99,235,0.5)] transition hover:brightness-110"
          >
            <LogIn className="h-4 w-4" />
            Entrar ou Criar Conta
          </Link>
        </div>
      </main>
    );
  }

  const completedCount = logs.filter((l) => l.status === "completed").length;
  const favoritesCount = logs.filter((l) => l.isFavorite).length;
  const backlogCount = logs.filter((l) => l.status === "backlog").length;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6">
      {/* Hero do Perfil */}
      <section className="media-hero rounded-[20px] p-5 text-white sm:p-7">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-2xl font-display text-xl font-extrabold text-white shadow-lg ring-2 ring-white/25"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-white">
                {user.name}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </section>

      {/* KPIs do Diário */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="media-card shimmer-top shimmer-emerald flex flex-col justify-between gap-2 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Concluídos
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {completedCount}
          </p>
        </div>
        <div className="media-card shimmer-top shimmer-purple flex flex-col justify-between gap-2 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Favoritos
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft)] text-[var(--accent-purple-text)]">
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {favoritesCount}
          </p>
        </div>
        <div className="media-card shimmer-top shimmer-blue flex flex-col justify-between gap-2 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Quero Ver/Jogar
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {backlogCount}
          </p>
        </div>
        <div className="media-card shimmer-top shimmer-blue flex flex-col justify-between gap-2 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Listas
            </p>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
              <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {lists.length}
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Histórico Recente (Diário) */}
        <section className="media-card shimmer-top shimmer-blue rounded-2xl p-5">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Diário Recente
          </h2>

          {loadingData ? (
            <div className="mt-4 space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--text-muted)]">
              Você ainda não registrou nenhum filme, série ou jogo. Abra qualquer item no catálogo para avaliar!
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
              {logs.map((log) => {
                const href =
                  log.mediaType === "person"
                    ? `/person/${log.externalId}`
                    : `/media/${log.mediaType}/${log.externalId}`;
                return (
                  <li key={log.id} className="flex items-start justify-between gap-3 py-3.5">
                    <div className="flex min-w-0 items-start gap-3">
                      {log.posterSnapshot ? (
                        <img
                          src={log.posterSnapshot}
                          alt={log.titleSnapshot}
                          className="h-14 w-10 shrink-0 rounded-lg object-cover"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <Link
                          href={href}
                          className="font-display truncate text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary-text)]"
                        >
                          {log.titleSnapshot}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-semibold text-[var(--text-secondary)]">
                            {getMediaTypeLabel(log.mediaType)}
                          </span>
                          <span className="rounded-full bg-[var(--accent-primary-soft)] px-2 py-0.5 font-semibold text-[var(--accent-primary-text)]">
                            {getStatusLabel(log.mediaType, log.status)}
                          </span>
                          {log.rating !== null ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--status-success-soft)] px-2 py-0.5 font-mono font-bold text-[var(--status-success-text)]">
                              <Star className="h-3 w-3 fill-current" />
                              {log.rating.toFixed(1)}
                            </span>
                          ) : null}
                          {log.isFavorite ? (
                            <Heart className="h-3.5 w-3.5 fill-[var(--accent-purple)] text-[var(--accent-purple)]" />
                          ) : null}
                        </div>
                        {log.review ? (
                          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                            {log.review}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDeleteLog(log.id)}
                      aria-label={`Remover ${log.titleSnapshot}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger-text)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Listas Personalizadas */}
        <section className="media-card shimmer-top shimmer-purple rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <ListPlus className="h-4 w-4 text-[var(--accent-purple-text)]" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Suas Listas
            </h2>
          </div>

          <form onSubmit={handleCreateList} className="mt-4 space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="new-list-title"
                className="block text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase"
              >
                Nome da lista
              </label>
              <input
                id="new-list-title"
                type="text"
                value={newListTitle}
                onChange={(e) => setNewListTitle(e.target.value)}
                placeholder="Ex: Melhores Sci-Fi"
                required
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="new-list-desc"
                className="block text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase"
              >
                Descrição (opcional)
              </label>
              <input
                id="new-list-desc"
                type="text"
                value={newListDesc}
                onChange={(e) => setNewListDesc(e.target.value)}
                placeholder="Tema ou observação curta"
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={creatingList}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#9333EA] to-[#800080] text-xs font-bold text-white shadow-[0_6px_16px_-4px_rgba(128,0,128,0.5)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {creatingList ? "Criando..." : "Criar lista"}
            </button>
          </form>

          <div className="mt-5 space-y-3">
            {lists.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-3.5 py-4 text-center text-xs text-[var(--text-muted)]">
                Nenhuma lista criada ainda. Monte coleções misturando filmes, séries, jogos e livros.
              </p>
            ) : null}
            {lists.map((list) => (
              <div
                key={list.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {list.title}
                  </h3>
                  <span className="font-mono text-[11px] font-bold text-[var(--text-muted)]">
                    {list.items.length} {list.items.length === 1 ? "item" : "itens"}
                  </span>
                </div>
                {list.description ? (
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{list.description}</p>
                ) : null}
                {list.items.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {list.items.map((it) => (
                      <Link
                        key={it.id}
                        href={
                          it.mediaType === "person"
                            ? `/person/${it.externalId}`
                            : `/media/${it.mediaType}/${it.externalId}`
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary-text)]"
                      >
                        {it.titleSnapshot}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modal de confirmação de saída (idêntico ao Bank Me) */}
      {confirmLogout ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="watch-logout-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !loggingOut) setConfirmLogout(false);
          }}
        >
          <div className="media-card shimmer-top shimmer-blue w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="watch-logout-title"
                  className="font-display text-lg font-bold text-[var(--text-primary)]"
                >
                  Sair da sua conta?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Tem certeza que deseja sair? Você será redirecionado para a tela inicial de perfis.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setConfirmLogout(false)}
                className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--surface-card)] disabled:opacity-50 cursor-pointer"
              >
                Continuar conectado
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="min-h-11 rounded-xl bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 text-xs font-bold text-white shadow-[0_6px_18px_-4px_rgba(37,99,235,0.5)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {loggingOut ? "Saindo..." : "Sair da conta"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
