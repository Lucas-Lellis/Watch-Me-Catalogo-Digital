"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Film,
  Gamepad2,
  Heart,
  ListPlus,
  LogIn,
  LogOut,
  Mail,
  Play,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import { WrappedModal } from "@/components/wrapped-modal";
import {
  getMediaTypeLabel,
  getStatusLabel,
  type ListDto,
  type MediaLogDto,
  type MediaType,
  type SessionUser,
} from "@/lib/types";

type DiaryMediaFilter = "all" | "movie" | "tv" | "anime" | "game" | "book";
type DiarySort = "recent" | "rating";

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
  const [wrappedOpen, setWrappedOpen] = useState(false);

  // Modal de Configurações da Conta (e-mail, senha, nome)
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accName, setAccName] = useState("");
  const [accEmail, setAccEmail] = useState("");
  const [accCurrentPwd, setAccCurrentPwd] = useState("");
  const [accNewPwd, setAccNewPwd] = useState("");
  const [accError, setAccError] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  function openAccountModal() {
    if (!user) return;
    setAccName(user.name);
    setAccEmail(user.email ?? "");
    setAccCurrentPwd("");
    setAccNewPwd("");
    setAccError("");
    setAccountModalOpen(true);
  }

  async function handleSaveAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setAccError("");

    const payload: Record<string, string> = {};
    if (accName.trim() !== user.name) payload.name = accName.trim();
    if (accEmail.trim().toLowerCase() !== (user.email ?? "")) {
      payload.email = accEmail.trim().toLowerCase();
    }
    if (accNewPwd.length > 0) {
      if (accNewPwd.length < 8) {
        setAccError("A nova senha precisa ter pelo menos 8 caracteres.");
        return;
      }
      payload.newPassword = accNewPwd;
    }
    if (accCurrentPwd.length > 0) {
      payload.currentPassword = accCurrentPwd;
    }

    if (Object.keys(payload).length === 0) {
      setAccountModalOpen(false);
      return;
    }

    setSavingAccount(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: SessionUser;
        detail?: string;
      } | null;
      if (!res.ok || !data?.user) {
        setAccError(data?.detail || "Não foi possível salvar as alterações.");
        return;
      }
      setUser(data.user);
      toast("Conta atualizada com sucesso!", "success");
      setAccountModalOpen(false);
    } finally {
      setSavingAccount(false);
    }
  }

  // Busca, filtro por mídia e ordenação do Diário
  const [diaryQuery, setDiaryQuery] = useState("");
  const [diaryMediaFilter, setDiaryMediaFilter] = useState<DiaryMediaFilter>("all");
  const [diarySort, setDiarySort] = useState<DiarySort>("recent");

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

  async function handleIncrementProgress(item: MediaLogDto, delta: number) {
    const nextVal = Math.max(0, (item.progressCurrent ?? 0) + delta);
    setLogs((prev) =>
      prev.map((l) =>
        l.id === item.id ? { ...l, progressCurrent: nextVal } : l
      )
    );
    await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mediaType: item.mediaType,
        externalId: item.externalId,
        titleSnapshot: item.titleSnapshot,
        posterSnapshot: item.posterSnapshot,
        status: item.status,
        rating: item.rating,
        review: item.review,
        isFavorite: item.isFavorite,
        progressCurrent: nextVal,
        progressTotal: item.progressTotal ?? null,
      }),
    });
    toast(
      item.mediaType === "book"
        ? `${item.titleSnapshot}: pág. ${nextVal}`
        : `${item.titleSnapshot}: ep. ${nextVal}`,
      "success"
    );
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

  const completedCount = useMemo(
    () => logs.filter((l) => l.status === "completed").length,
    [logs]
  );
  const favoritesCount = useMemo(
    () => logs.filter((l) => l.isFavorite).length,
    [logs]
  );
  const backlogCount = useMemo(
    () => logs.filter((l) => l.status === "backlog").length,
    [logs]
  );

  // Top 4 Favoritos (estilo Letterboxd "Four Favorites")
  const topFavorites = useMemo(() => {
    return logs
      .filter((l) => l.isFavorite && l.mediaType !== "person")
      .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
      .slice(0, 4);
  }, [logs]);

  // Em andamento ("Continuar vendo / jogando / lendo")
  const inProgressItems = useMemo(
    () => logs.filter((l) => l.status === "in_progress" && l.mediaType !== "person"),
    [logs]
  );

  // Estatísticas do Diário (Nota média + Distribuição 1★ a 5★ + Contagem por mídia)
  const diaryStats = useMemo(() => {
    const rated = logs.filter((l) => typeof l.rating === "number" && l.rating > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((s, l) => s + (l.rating ?? 0), 0) / rated.length
        : null;

    const buckets = [1, 2, 3, 4, 5].map((star) => ({
      star,
      count: rated.filter((l) => Math.max(1, Math.min(5, Math.round(l.rating ?? 0))) === star)
        .length,
    }));
    const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

    const byType: Record<"movie" | "tv" | "anime" | "game" | "book", number> = {
      movie: 0,
      tv: 0,
      anime: 0,
      game: 0,
      book: 0,
    };
    for (const l of logs) {
      if (l.mediaType in byType) {
        byType[l.mediaType as keyof typeof byType] += 1;
      }
    }

    return { ratedCount: rated.length, avgRating, buckets, maxBucket, byType };
  }, [logs]);

  // Diário filtrado + ordenado
  const filteredLogs = useMemo(() => {
    const q = diaryQuery.trim().toLowerCase();
    const list = logs.filter((l) => {
      if (diaryMediaFilter !== "all" && l.mediaType !== diaryMediaFilter) return false;
      if (q && !l.titleSnapshot.toLowerCase().includes(q)) return false;
      return true;
    });
    if (diarySort === "rating") {
      return [...list].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    }
    return list;
  }, [logs, diaryQuery, diaryMediaFilter, diarySort]);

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
            Seu Diário &amp; Listas
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Entre na sua conta para acompanhar filmes assistidos, jogos zerados, favoritos e criar listas personalizadas.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#0066FF] px-6 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff]"
          >
            <LogIn className="h-4 w-4" />
            Entrar ou Criar Conta
          </Link>
        </div>
      </main>
    );
  }

  function getItemHref(mediaType: MediaType, externalId: string) {
    return mediaType === "person"
      ? `/person/${externalId}`
      : `/media/${mediaType}/${externalId}`;
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6">
      {/* Hero do Perfil */}
      <section className="media-hero rounded-3xl p-5 text-white sm:p-7">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-2xl font-display text-xl font-extrabold text-white shadow-lg ring-2 ring-white/25"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-sky-300 uppercase">
                Diário pessoal
              </p>
              <h1 className="font-display text-2xl font-extrabold text-white">
                {user.name}
              </h1>
              <p className="mt-0.5 text-xs text-white/70">
                {user.email || `@${user.username}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0066FF] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Wrapped
            </button>
            <button
              type="button"
              onClick={openAccountModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/20 cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              Conta
            </button>
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sair
            </button>
          </div>
        </div>
      </section>

      {/* Aviso de migração para contas antigas sem e-mail/senha */}
      {!user.email || !user.hasPassword ? (
        <section
          aria-label="Configurar e-mail e senha"
          className="media-card shimmer-top shimmer-blue flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Finalize sua conta com e-mail e senha
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Adicione um e-mail e uma senha para acessar seu diário de qualquer dispositivo com segurança. Todos os seus registros serão mantidos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAccountModal}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#0066FF] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff] cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Configurar agora
          </button>
        </section>
      ) : null}

      {/* KPIs do Diário */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="media-card shimmer-top shimmer-emerald flex flex-col justify-between gap-2 rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Concluídos
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {completedCount}
          </p>
        </div>
        <div className="media-card shimmer-top shimmer-purple flex flex-col justify-between gap-2 rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Favoritos
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft)] text-[var(--accent-purple-text)]">
              <Heart className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {favoritesCount}
          </p>
        </div>
        <div className="media-card shimmer-top shimmer-blue flex flex-col justify-between gap-2 rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Quero Ver
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {backlogCount}
          </p>
        </div>
        <div className="media-card shimmer-top shimmer-blue flex flex-col justify-between gap-2 rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
              Listas
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
              <ListPlus className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-[var(--text-primary)]">
            {lists.length}
          </p>
        </div>
      </section>

      {/* Continuar vendo / jogando / lendo (in_progress) */}
      {!loadingData && inProgressItems.length > 0 ? (
        <section className="media-card shimmer-top shimmer-blue rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0066FF]/15 text-[#4d94ff]">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                Em andamento
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                O que você está assistindo, jogando ou lendo agora
              </p>
            </div>
          </div>
          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {inProgressItems.map((item) => {
              const supportsProgress =
                item.mediaType === "tv" ||
                item.mediaType === "anime" ||
                item.mediaType === "book";
              const unit = item.mediaType === "book" ? "pág." : "ep.";
              const step = item.mediaType === "book" ? 10 : 1;
              return (
                <div
                  key={item.id}
                  className="group flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/75 p-2.5 transition hover:border-[var(--accent-primary-border)] hover:bg-[var(--surface-card)]"
                >
                  <Link
                    href={getItemHref(item.mediaType, item.externalId)}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    {item.posterSnapshot ? (
                      <img
                        src={item.posterSnapshot}
                        alt={item.titleSnapshot}
                        className="h-14 w-10 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-card)] text-[var(--text-muted)]">
                        <Film className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)]">
                        {item.titleSnapshot}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                        {getMediaTypeLabel(item.mediaType)}
                        {supportsProgress
                          ? ` · ${unit} ${item.progressCurrent ?? 0}${item.progressTotal ? `/${item.progressTotal}` : ""}`
                          : ` · ${getStatusLabel(item.mediaType, item.status)}`}
                      </p>
                    </div>
                  </Link>
                  {supportsProgress ? (
                    <button
                      type="button"
                      onClick={() => void handleIncrementProgress(item, step)}
                      className="inline-flex h-8 shrink-0 items-center rounded-full bg-[#0066FF] px-2.5 font-mono text-[11px] font-extrabold text-white transition hover:bg-[#1a75ff] cursor-pointer"
                    >
                      +{step} {unit}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Top 4 Favoritos + Estatísticas estilo Letterboxd */}
      {!loadingData && (topFavorites.length > 0 || diaryStats.ratedCount > 0) ? (
        <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Vitrine Top 4 Favoritos */}
          {topFavorites.length > 0 ? (
            <div className="media-card shimmer-top shimmer-purple rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 fill-[var(--accent-purple)] text-[var(--accent-purple)]" />
                  <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                    Top {topFavorites.length} Favoritos
                  </h2>
                </div>
                <span className="font-mono text-[11px] font-bold text-[var(--text-muted)]">
                  Vitrine
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {topFavorites.map((fav) => (
                  <Link
                    key={fav.id}
                    href={getItemHref(fav.mediaType, fav.externalId)}
                    className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] transition hover:-translate-y-0.5 hover:border-[var(--accent-purple-border)]"
                  >
                    <div className="aspect-[2/3] w-full overflow-hidden">
                      {fav.posterSnapshot ? (
                        <img
                          src={fav.posterSnapshot}
                          alt={fav.titleSnapshot}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center p-2 text-center text-xs font-bold text-[var(--text-muted)]">
                          {fav.titleSnapshot}
                        </div>
                      )}
                    </div>
                    {fav.rating !== null ? (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-black/75 px-2 py-0.5 font-mono text-[10px] font-extrabold text-amber-300">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        {fav.rating.toFixed(1)}
                      </span>
                    ) : null}
                    <div className="p-2">
                      <p className="truncate font-display text-xs font-bold text-[var(--text-primary)]">
                        {fav.titleSnapshot}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {/* Estatísticas do Diário */}
          <div className="media-card shimmer-top shimmer-emerald flex flex-col justify-between gap-4 rounded-3xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-soft)] text-[var(--status-success-text)]">
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                    Estatísticas
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {diaryStats.ratedCount}{" "}
                    {diaryStats.ratedCount === 1 ? "obra avaliada" : "obras avaliadas"}
                  </p>
                </div>
              </div>
              {diaryStats.avgRating !== null ? (
                <div className="shrink-0 text-right">
                  <p className="inline-flex items-center gap-1 font-mono text-lg font-extrabold leading-none text-amber-400">
                    <Star className="h-4 w-4 fill-current" />
                    {diaryStats.avgRating.toFixed(1)}
                  </p>
                  <p className="mt-0.5 text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                    Média
                  </p>
                </div>
              ) : null}
            </div>

            {/* Histograma de 1★ a 5★ */}
            {diaryStats.ratedCount > 0 ? (
              <div className="space-y-1.5">
                {[...diaryStats.buckets].reverse().map((b) => {
                  const pct = Math.round((b.count / diaryStats.maxBucket) * 100);
                  return (
                    <div key={b.star} className="flex items-center gap-2.5 text-xs">
                      <span className="inline-flex w-9 shrink-0 items-center gap-0.5 font-mono font-bold text-amber-400">
                        {b.star}
                        <Star className="h-3 w-3 fill-current" />
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className="h-full rounded-full bg-[#0066FF] transition-all duration-300"
                          style={{ width: `${b.count > 0 ? Math.max(8, pct) : 0}%` }}
                        />
                      </div>
                      <span className="w-6 shrink-0 text-right font-mono text-[11px] font-bold tabular-nums text-[var(--text-muted)]">
                        {b.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-3 text-center text-xs text-[var(--text-muted)]">
                Avalie obras com estrelas para ver sua distribuição aqui.
              </p>
            )}

            {/* Contagem por mídia */}
            <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                <Film className="h-3 w-3 text-[#4d94ff]" />
                {diaryStats.byType.movie} Filmes
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                <Tv className="h-3 w-3 text-emerald-400" />
                {diaryStats.byType.tv} Séries
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                <Sparkles className="h-3 w-3 text-pink-400" />
                {diaryStats.byType.anime} Animes
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                <Gamepad2 className="h-3 w-3 text-purple-400" />
                {diaryStats.byType.game} Jogos
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                <BookOpen className="h-3 w-3 text-amber-400" />
                {diaryStats.byType.book} Livros
              </span>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Histórico Recente (Diário com busca, filtros e ordenação) */}
        <section className="media-card shimmer-top shimmer-blue rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              Diário ({filteredLogs.length})
            </h2>
            <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => setDiarySort("recent")}
                className={`h-7 rounded-full px-3 text-[11px] font-bold transition cursor-pointer ${
                  diarySort === "recent"
                    ? "bg-[#0066FF] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Recentes
              </button>
              <button
                type="button"
                onClick={() => setDiarySort("rating")}
                className={`h-7 rounded-full px-3 text-[11px] font-bold transition cursor-pointer ${
                  diarySort === "rating"
                    ? "bg-[#0066FF] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Maior nota
              </button>
            </div>
          </div>

          {/* Busca + Pílulas de tipo de mídia */}
          {logs.length > 0 ? (
            <div className="mt-3.5 space-y-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={diaryQuery}
                  onChange={(e) => setDiaryQuery(e.target.value)}
                  placeholder="Buscar no seu diário..."
                  aria-label="Buscar no seu diário"
                  className="h-10 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] pr-9 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {diaryQuery ? (
                  <button
                    type="button"
                    onClick={() => setDiaryQuery("")}
                    aria-label="Limpar busca do diário"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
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
                  const active = diaryMediaFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setDiaryMediaFilter(chip.id)}
                      className={`h-8 rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "border-transparent bg-[#0066FF] text-white"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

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
          ) : filteredLogs.length === 0 ? (
            <p className="mt-6 py-4 text-center text-xs text-[var(--text-muted)]">
              Nenhum registro encontrado com os filtros atuais.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
              {filteredLogs.map((log) => {
                const href = getItemHref(log.mediaType, log.externalId);
                return (
                  <li key={log.id} className="flex items-start justify-between gap-3 py-3.5">
                    <div className="flex min-w-0 items-start gap-3">
                      {log.posterSnapshot ? (
                        <img
                          src={log.posterSnapshot}
                          alt={log.titleSnapshot}
                          className="h-14 w-10 shrink-0 rounded-xl object-cover"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <Link
                          href={href}
                          className="font-display block truncate text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary-text)]"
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
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger-text)] cursor-pointer"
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
        <section className="media-card shimmer-top shimmer-purple rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <ListPlus className="h-4 w-4 text-[var(--accent-purple-text)]" />
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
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
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#0066FF] text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.55)] transition hover:bg-[#1a75ff] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {creatingList ? "Criando..." : "Criar lista"}
            </button>
          </form>

          <div className="mt-5 space-y-3">
            {lists.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-3.5 py-4 text-center text-xs text-[var(--text-muted)]">
                Nenhuma lista criada ainda. Monte coleções misturando filmes, séries, jogos e livros.
              </p>
            ) : null}
            {lists.map((list) => (
              <div
                key={list.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 p-3.5"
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
                        href={getItemHref(it.mediaType, it.externalId)}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary-text)]"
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

      {/* Modal de confirmação de saída */}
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
                  Tem certeza que deseja sair? Você precisará informar seu e-mail e senha para entrar novamente.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setConfirmLogout(false)}
                className="min-h-11 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--surface-card)] disabled:opacity-50 cursor-pointer"
              >
                Continuar conectado
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="min-h-11 rounded-full bg-[#0066FF] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff] disabled:opacity-50 cursor-pointer"
              >
                {loggingOut ? "Saindo..." : "Sair da conta"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {/* Modal de Configurações da Conta */}
      {accountModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="watch-account-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingAccount) setAccountModalOpen(false);
          }}
        >
          <div className="media-card shimmer-top shimmer-blue w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="watch-account-title"
                  className="font-display text-lg font-bold text-[var(--text-primary)]"
                >
                  Dados da conta
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Atualize seu nome, e-mail ou senha de acesso.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                aria-label="Fechar"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="mt-5 space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="acc-name" className="text-xs font-bold text-[var(--text-secondary)]">
                  Nome
                </label>
                <input
                  id="acc-name"
                  type="text"
                  value={accName}
                  maxLength={50}
                  onChange={(e) => setAccName(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[#0066FF] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="acc-email" className="text-xs font-bold text-[var(--text-secondary)]">
                  E-mail
                </label>
                <input
                  id="acc-email"
                  type="email"
                  value={accEmail}
                  placeholder="voce@exemplo.com"
                  onChange={(e) => setAccEmail(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0066FF] focus:outline-none"
                />
              </div>

              {user.hasPassword ? (
                <div className="space-y-1">
                  <label htmlFor="acc-current-pwd" className="text-xs font-bold text-[var(--text-secondary)]">
                    Senha atual (obrigatória para trocar e-mail ou senha)
                  </label>
                  <input
                    id="acc-current-pwd"
                    type="password"
                    value={accCurrentPwd}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    onChange={(e) => setAccCurrentPwd(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0066FF] focus:outline-none"
                  />
                </div>
              ) : null}

              <div className="space-y-1">
                <label htmlFor="acc-new-pwd" className="text-xs font-bold text-[var(--text-secondary)]">
                  {user.hasPassword ? "Nova senha (opcional)" : "Definir senha (mínimo 8 caracteres)"}
                </label>
                <input
                  id="acc-new-pwd"
                  type="password"
                  value={accNewPwd}
                  autoComplete="new-password"
                  placeholder="Mínimo de 8 caracteres"
                  onChange={(e) => setAccNewPwd(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0066FF] focus:outline-none"
                />
              </div>

              {accError ? (
                <p
                  role="alert"
                  className="rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--status-danger-text)]"
                >
                  {accError}
                </p>
              ) : null}

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingAccount}
                  onClick={() => setAccountModalOpen(false)}
                  className="min-h-11 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--surface-card)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="min-h-11 rounded-full bg-[#0066FF] px-4 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff] disabled:opacity-50 cursor-pointer"
                >
                  {savingAccount ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <WrappedModal
        open={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        userName={user.name}
        logs={logs}
      />
    </main>
  );
}
