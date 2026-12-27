"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Lock, Moon, Pencil, Plus, Settings2, Sun, Trash2, X } from "lucide-react";
import { useApp } from "@/components/app-providers";
import { PinKeypadField } from "@/components/pin-keypad-field";

interface PublicProfile {
  id: string;
  username: string;
  name: string;
  avatarColor: string;
  hasPin: boolean;
}

const AVATAR_COLORS = [
  { nome: "Azul", hex: "#2563EB" },
  { nome: "Esmeralda", hex: "#059669" },
  { nome: "Rosa", hex: "#F43F5E" },
  { nome: "Ciano", hex: "#0EA5E9" },
  { nome: "Âmbar", hex: "#F59E0B" },
  { nome: "Violeta", hex: "#8B5CF6" },
] as const;

const LAST_USER_KEY = "catalogo_midia_last_username";

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function slugifyUsername(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 32);
}

export default function LoginPage() {
  const router = useRouter();
  const { setUser, toast, theme, toggleTheme } = useApp();
  const isDark = theme === "dark";

  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [lastUsername, setLastUsername] = useState<string | null>(null);
  const [manageMode, setManageMode] = useState(false);

  // Tela de desbloqueio por PIN (idêntica ao Muscle Sands)
  const [unlockingProfile, setUnlockingProfile] = useState<PublicProfile | null>(null);
  const [unlockPin, setUnlockPin] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [enteringProfileId, setEnteringProfileId] = useState<string | null>(null);

  // Modal Criar / Editar Perfil (idêntico ao Muscle Sands)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<PublicProfile | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [colorInput, setColorInput] = useState<string>(AVATAR_COLORS[0].hex);
  const [usePin, setUsePin] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [currentPinInput, setCurrentPinInput] = useState("");
  const [formError, setFormError] = useState("");
  const [pinFormError, setPinFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Confirmação de exclusão
  const [deletingProfile, setDeletingProfile] = useState<PublicProfile | null>(null);
  const [deletePinInput, setDeletePinInput] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_USER_KEY);
      if (saved) setLastUsername(saved);
    } catch {}

    let active = true;
    fetch("/api/auth/profiles", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { profiles?: PublicProfile[] } | null) => {
        if (!active) return;
        setProfiles(data?.profiles ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProfiles(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function openCreateModal() {
    setEditingProfile(null);
    setNameInput("");
    setColorInput(AVATAR_COLORS[profiles.length % AVATAR_COLORS.length].hex);
    setUsePin(false);
    setPinInput("");
    setCurrentPinInput("");
    setFormError("");
    setPinFormError("");
    setModalOpen(true);
  }

  function openEditModal(profile: PublicProfile) {
    setEditingProfile(profile);
    setNameInput(profile.name || profile.username);
    setColorInput(profile.avatarColor || AVATAR_COLORS[0].hex);
    setUsePin(Boolean(profile.hasPin));
    setPinInput("");
    setCurrentPinInput("");
    setFormError("");
    setPinFormError("");
    setModalOpen(true);
  }

  async function finishLogin(
    userObj: { id: string; username: string; name: string; avatarColor: string },
    created = false
  ) {
    try {
      localStorage.setItem(LAST_USER_KEY, userObj.username.toLowerCase());
    } catch {}
    setUser(userObj);
    toast(
      created
        ? `Perfil "${userObj.name}" criado com sucesso!`
        : `Bem-vindo, ${userObj.name}!`,
      "success"
    );
    router.replace("/");
    router.refresh();
  }

  async function handleSelectProfile(profile: PublicProfile) {
    if (manageMode) {
      openEditModal(profile);
      return;
    }
    setUnlockError("");
    if (!profile.hasPin) {
      setEnteringProfileId(profile.id);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: profile.username, pin: null }),
        });
        const data = (await res.json().catch(() => null)) as {
          user?: { id: string; username: string; name: string; avatarColor: string };
          detail?: string;
        } | null;
        if (!res.ok || !data?.user) {
          setUnlockError(data?.detail || "Não foi possível entrar neste perfil.");
          return;
        }
        await finishLogin(data.user, false);
      } finally {
        setEnteringProfileId(null);
      }
      return;
    }

    setUnlockingProfile(profile);
    setUnlockPin("");
    setUnlockError("");
  }

  function closeUnlockScreen() {
    setUnlockingProfile(null);
    setUnlockPin("");
    setUnlockError("");
  }

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!unlockingProfile) return;
    if (unlockPin.length < 4 || unlockPin.length > 6) {
      setUnlockError("A senha numérica precisa ter entre 4 e 6 dígitos.");
      return;
    }

    setUnlocking(true);
    setUnlockError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: unlockingProfile.username, pin: unlockPin }),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: { id: string; username: string; name: string; avatarColor: string };
        detail?: string;
      } | null;
      if (!res.ok || !data?.user) {
        setUnlockError(data?.detail || "PIN incorreto. Tente novamente.");
        return;
      }
      await finishLogin(data.user, false);
    } finally {
      setUnlocking(false);
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setFormError("Informe o nome do perfil para continuar.");
      return;
    }

    if (editingProfile) {
      const requiresCurrentPin = Boolean(
        editingProfile.hasPin && (!usePin || pinInput.length > 0)
      );
      if (requiresCurrentPin && (currentPinInput.length < 4 || currentPinInput.length > 6)) {
        setFormError("Informe o PIN atual (4 a 6 dígitos) para alterar ou desativar a senha.");
        return;
      }
      const mustProvidePin =
        usePin && (!editingProfile.hasPin || pinInput.length > 0);
      if (mustProvidePin && (pinInput.length < 4 || pinInput.length > 6)) {
        setPinFormError("A senha numérica precisa ter entre 4 e 6 dígitos.");
        return;
      }

      setSubmitting(true);
      setFormError("");
      setPinFormError("");
      try {
        const payload: Record<string, unknown> = {
          name: trimmed,
          avatarColor: colorInput,
        };
        if (!usePin && editingProfile.hasPin) {
          payload.pin = null;
          payload.currentPin = currentPinInput;
        } else if (usePin && pinInput.length >= 4) {
          payload.pin = pinInput;
          if (editingProfile.hasPin) {
            payload.currentPin = currentPinInput;
          }
        }

        const res = await fetch(`/api/auth/profiles/${editingProfile.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => null)) as {
          profile?: PublicProfile;
          detail?: string;
        } | null;
        if (!res.ok || !data?.profile) {
          setFormError(data?.detail || "Não foi possível atualizar o perfil.");
          return;
        }
        setProfiles((prev) =>
          prev.map((item) => (item.id === data.profile!.id ? data.profile! : item))
        );
        toast(`Perfil "${data.profile.name}" atualizado.`, "success");
        setModalOpen(false);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const username = slugifyUsername(trimmed);
    if (username.length < 2) {
      setFormError("Informe um nome válido com pelo menos 2 caracteres.");
      return;
    }
    if (usePin && (pinInput.length < 4 || pinInput.length > 6)) {
      setPinFormError("A senha numérica precisa ter entre 4 e 6 dígitos.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    setPinFormError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          username,
          avatarColor: colorInput,
          pin: usePin ? pinInput : null,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: { id: string; username: string; name: string; avatarColor: string };
        detail?: string;
      } | null;
      if (!res.ok || !data?.user) {
        setFormError(data?.detail || "Não foi possível criar o perfil.");
        return;
      }
      setModalOpen(false);
      await finishLogin(data.user, true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteProfile() {
    if (!deletingProfile) return;
    if (deletingProfile.hasPin && (deletePinInput.length < 4 || deletePinInput.length > 6)) {
      setDeleteError("Informe o PIN atual para excluir este perfil.");
      return;
    }
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/auth/profiles/${deletingProfile.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          deletingProfile.hasPin ? { currentPin: deletePinInput } : {}
        ),
      });
      const data = (await res.json().catch(() => null)) as { detail?: string } | null;
      if (!res.ok) {
        setDeleteError(data?.detail || "Não foi possível excluir o perfil.");
        return;
      }
      setProfiles((prev) => prev.filter((item) => item.id !== deletingProfile.id));
      toast(`Perfil "${deletingProfile.name}" excluído.`, "info");
      setDeletingProfile(null);
      setDeletePinInput("");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden py-7 sm:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#0066FF]/18 via-[#0066FF]/10 to-[#22C55E]/10 blur-3xl"
      />

      {/* Botão de tema Claro / Escuro (idêntico ao Muscle Sands e Bank Me) */}
      <div className="absolute top-[max(0.85rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-10">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
          aria-label={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
          aria-pressed={isDark}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)]/92 px-3.5 text-xs font-bold text-[var(--text-primary)] shadow-xs backdrop-blur-md transition hover:border-[var(--accent-primary-border)] hover:text-[var(--accent-primary-text)] active:scale-95 cursor-pointer"
        >
          {isDark ? (
            <>
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>Claro</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[var(--accent-primary-text)]" aria-hidden="true" />
              <span>Escuro</span>
            </>
          )}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-lg px-4 sm:px-5 landscape:max-w-3xl">
        {/* Cabeçalho da Marca */}
        <header className="mb-7 flex flex-col items-center text-center sm:mb-10 landscape:mb-5">
          <div className="relative mb-3.5 sm:mb-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2.5 rounded-3xl bg-[#2563EB]/25 blur-xl"
            />
            <img
              src="/icon.svg?v=4"
              alt=""
              aria-hidden="true"
              className="relative h-14 w-14 rounded-[18px] shadow-lg ring-1 ring-white/15 sm:h-16 sm:w-16 sm:rounded-[20px]"
            />
          </div>
          <p className="font-mono text-[11px] font-bold tracking-[0.22em] text-[var(--accent-primary-text)] uppercase">
            Watch Me
          </p>
          <h1 className="font-display mt-1.5 text-balance text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[1.85rem]">
            {unlockingProfile ? `Olá, ${unlockingProfile.name}` : "Quem vai assistir hoje?"}
          </h1>
          <p className="mt-1.5 max-w-sm text-pretty text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
            {unlockingProfile
              ? "Digite seu PIN numérico para desbloquear seu diário."
              : "Toque no seu perfil para abrir seus filmes, livros e jogos."}
          </p>
        </header>

        {/* Tela de Desbloqueio por PIN */}
        {unlockingProfile ? (
          <div className="media-card shimmer-top shimmer-purple mx-auto w-full max-w-[400px] rounded-3xl p-5 sm:p-6">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={closeUnlockScreen}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Trocar perfil
            </button>

            <div className="mb-5 flex flex-col items-center text-center">
              <span
                className="font-display flex h-20 w-20 items-center justify-center rounded-2xl text-3xl font-extrabold text-white ring-2 ring-white/20"
                style={{
                  backgroundColor: unlockingProfile.avatarColor || "#2563EB",
                  boxShadow: `0 14px 28px -8px ${unlockingProfile.avatarColor || "#2563EB"}aa`,
                }}
              >
                {getInitials(unlockingProfile.name)}
              </span>
            </div>

            <form onSubmit={handleUnlockSubmit} noValidate className="space-y-4">
              <PinKeypadField
                id="watch-unlock-pin"
                value={unlockPin}
                onChange={(next) => {
                  setUnlockPin(next);
                  if (unlockError) setUnlockError("");
                }}
                error={unlockError}
                autoFocus
                defaultShowKeypad
                autoComplete="current-password"
              />

              <button
                type="submit"
                disabled={unlocking}
                className="min-h-12 w-full rounded-[14px] bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 text-sm font-bold text-white shadow-[0_6px_18px_-4px_rgba(37,99,235,0.5)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {unlocking ? "Verificando..." : "Desbloquear e entrar"}
              </button>
            </form>
          </div>
        ) : null}

        {/* Estado de Carregamento */}
        {!unlockingProfile && loadingProfiles ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 landscape:grid-cols-3">
            {[0, 1, 2].map((k) => (
              <div
                key={k}
                className="media-card flex animate-pulse flex-col items-center rounded-3xl p-5"
              >
                <div className="h-24 w-24 rounded-2xl bg-[var(--surface-subtle)]" />
                <div className="mt-4 h-4 w-20 rounded bg-[var(--surface-subtle)]" />
              </div>
            ))}
          </div>
        ) : null}

        {/* Grid de Perfis (Estilo Netflix — idêntico ao Muscle Sands) */}
        {!unlockingProfile && !loadingProfiles ? (
          <>
            <section aria-label="Perfis cadastrados">
              <div
                className={
                  profiles.length <= 1
                    ? "mx-auto grid max-w-sm grid-cols-2 gap-3.5 sm:gap-4"
                    : "grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 landscape:grid-cols-3"
                }
              >
                {profiles.map((p) => {
                  const initials = getInitials(p.name || p.username);
                  const color = p.avatarColor || "#2563EB";
                  const isLastUsed = lastUsername === p.username.toLowerCase();

                  return (
                    <div key={p.id} className="relative">
                      <button
                        type="button"
                        disabled={enteringProfileId === p.id}
                        onClick={() => void handleSelectProfile(p)}
                        className={`media-card media-card-interactive shimmer-top ${
                          isLastUsed && !manageMode
                            ? "shimmer-blue border-[var(--accent-primary-border)] shadow-md hover:shadow-lg"
                            : "shimmer-purple hover:border-[var(--border-strong)] hover:shadow-md"
                        } group flex w-full flex-col items-center rounded-3xl p-5 text-center transition-all hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 cursor-pointer`}
                      >
                        <div className="relative">
                          <span
                            className="font-display flex h-24 w-24 items-center justify-center rounded-2xl text-3xl font-extrabold text-white ring-2 ring-white/20 transition-transform duration-200 group-hover:scale-105"
                            style={{
                              backgroundColor: color,
                              boxShadow: `0 14px 28px -8px ${color}aa, inset 0 1px 0 rgba(255,255,255,0.3)`,
                            }}
                            aria-hidden="true"
                          >
                            {initials}
                          </span>
                          {manageMode ? (
                            <span className="absolute -right-1.5 -bottom-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-canvas)] text-[var(--text-primary)] shadow">
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          ) : p.hasPin ? (
                            <span
                              title="Protegido com PIN"
                              className="absolute -right-1.5 -bottom-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--accent-primary-border)] bg-[var(--surface-canvas)] text-[var(--accent-primary-text)] shadow"
                            >
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          ) : null}
                        </div>

                        <span className="font-display mt-4 w-full truncate text-base font-bold text-[var(--text-primary)]">
                          {p.name}
                        </span>

                        {manageMode ? (
                          <span className="mt-1 text-xs font-medium text-[var(--text-muted)]">
                            Toque para editar
                          </span>
                        ) : enteringProfileId === p.id ? (
                          <span className="mt-1.5 text-xs font-semibold text-[var(--accent-primary-text)]">
                            Entrando...
                          </span>
                        ) : isLastUsed ? (
                          <span className="mt-1.5 inline-flex items-center rounded-full bg-[var(--accent-primary-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-primary-text)]">
                            Continuar
                          </span>
                        ) : (
                          <span className="mt-1 text-xs text-[var(--text-muted)]">
                            Abrir diário
                          </span>
                        )}
                      </button>

                      {manageMode ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingProfile(p);
                            setDeletePinInput("");
                            setDeleteError("");
                          }}
                          aria-label={`Excluir perfil ${p.name}`}
                          className="absolute -top-2 -right-2 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--status-danger-text)]/50 bg-[var(--surface-canvas)] text-[var(--status-danger-text)] shadow-lg transition-colors hover:bg-[var(--status-danger-text)] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  );
                })}

                {/* Card Adicionar Perfil (idêntico ao Muscle Sands) */}
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="flex min-h-[178px] flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] p-5 text-center transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--surface-card)] active:scale-[0.98] cursor-pointer"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--accent-primary-text)]">
                    <Plus className="h-8 w-8" aria-hidden="true" />
                  </span>
                  <span className="mt-4 text-sm font-bold text-[var(--text-primary)]">
                    Adicionar Perfil
                  </span>
                  <span className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Novo usuário
                  </span>
                </button>
              </div>
            </section>

            {/* Botão Gerenciar perfis (idêntico ao Muscle Sands) */}
            {profiles.length > 0 ? (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setManageMode((prev) => !prev)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Settings2 className="h-4 w-4" aria-hidden="true" />
                  {manageMode ? "Concluir gerenciamento" : "Gerenciar perfis"}
                </button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {/* Modal Novo Perfil (idêntico ao Muscle Sands) */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="watch-new-profile-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setModalOpen(false);
          }}
        >
          <div className="media-card flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h2
                  id="watch-new-profile-title"
                  className="font-display text-lg font-bold text-[var(--text-primary)]"
                >
                  {editingProfile ? "Editar perfil" : "Novo perfil"}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Cada perfil guarda seu diário de filmes, séries, jogos, notas e listas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              id="watch-profile-editor-form"
              onSubmit={handleCreateSubmit}
              autoComplete="off"
              className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
            >
              {/* Preview ao vivo */}
              <div className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] py-5">
                <span
                  className="font-display flex h-24 w-24 items-center justify-center rounded-2xl text-3xl font-extrabold text-white ring-2 ring-white/20 transition-colors"
                  style={{
                    backgroundColor: colorInput,
                    boxShadow: `0 14px 28px -8px ${colorInput}aa`,
                  }}
                >
                  {getInitials(nameInput || "Novo")}
                </span>
                <p className="mt-3 text-base font-bold text-[var(--text-primary)]">
                  {nameInput.trim() || "Nome do perfil"}
                </p>
              </div>

              {/* Campo Nome */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="watch-profile-name"
                  className="text-sm font-semibold text-[var(--text-primary)]"
                >
                  Nome do perfil
                </label>
                <input
                  id="watch-profile-name"
                  type="text"
                  value={nameInput}
                  maxLength={40}
                  autoFocus
                  placeholder="Ex.: Lucas, Lavínia..."
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (formError) setFormError("");
                  }}
                  className="min-h-12 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {formError ? (
                  <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
                    {formError}
                  </p>
                ) : null}
              </div>

              {/* Seletor de Cor (idêntico ao Muscle Sands) */}
              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-semibold text-[var(--text-primary)]">
                  Cor do avatar
                </legend>
                <div className="grid grid-cols-3 gap-2.5">
                  {AVATAR_COLORS.map((option) => {
                    const selected = option.hex === colorInput;
                    return (
                      <button
                        key={option.hex}
                        type="button"
                        onClick={() => setColorInput(option.hex)}
                        aria-pressed={selected}
                        className={`flex min-h-12 items-center gap-2.5 rounded-xl border px-3 transition-colors cursor-pointer ${
                          selected
                            ? "border-[var(--accent-primary)] bg-[var(--surface-card)]"
                            : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: option.hex }}
                        >
                          {selected ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                        </span>
                        <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {option.nome}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Opção de Proteção por PIN */}
              <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]">
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Proteger com PIN
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {usePin
                          ? "Pede senha numérica de 4 a 6 dígitos ao entrar"
                          : "Sem senha — acesso direto ao tocar no perfil"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={usePin}
                    aria-label="Proteger perfil com PIN"
                    onClick={() => {
                      setUsePin((prev) => {
                        const next = !prev;
                        if (!next) {
                          setPinInput("");
                          setPinFormError("");
                        }
                        return next;
                      });
                    }}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                      usePin
                        ? "border-[#2563EB] bg-[#2563EB]"
                        : "border-[var(--border-strong)] bg-[var(--surface-card)]"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        usePin ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {usePin ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3">
                    {editingProfile?.hasPin ? (
                      <p className="mb-2 text-xs text-[var(--text-muted)]">
                        Deixe em branco para manter o PIN atual ou informe um novo PIN.
                      </p>
                    ) : null}
                    <PinKeypadField
                      id="watch-create-pin"
                      label={editingProfile?.hasPin ? "Novo PIN (opcional)" : "Senha numérica (PIN)"}
                      value={pinInput}
                      onChange={(next) => {
                        setPinInput(next);
                        if (pinFormError) setPinFormError("");
                      }}
                      error={pinFormError}
                      defaultShowKeypad={!editingProfile?.hasPin}
                      autoComplete="new-password"
                    />
                  </div>
                ) : null}
                {editingProfile?.hasPin && (!usePin || pinInput.length > 0) ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3">
                    <PinKeypadField
                      id="watch-current-pin"
                      label="PIN atual"
                      value={currentPinInput}
                      onChange={(next) => {
                        setCurrentPinInput(next);
                        if (formError) setFormError("");
                      }}
                      defaultShowKeypad
                      autoComplete="current-password"
                    />
                  </div>
                ) : null}
              </div>
            </form>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border-subtle)] px-5 py-4">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="min-h-12 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-card)] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="watch-profile-editor-form"
                disabled={submitting}
                className="min-h-12 rounded-[14px] bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-4 text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Salvando..." : editingProfile ? "Salvar" : "Criar perfil"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal Confirmar Exclusão */}
      {deletingProfile ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="watch-delete-profile-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeletingProfile(null);
          }}
        >
          <div className="media-card w-full max-w-md rounded-t-3xl p-5 sm:rounded-3xl">
            <h2
              id="watch-delete-profile-title"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Excluir perfil &ldquo;{deletingProfile.name}&rdquo;?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              Todo o diário, avaliações, favoritos e listas deste perfil serão removidos permanentemente.
            </p>

            {deletingProfile.hasPin ? (
              <div className="mt-4">
                <PinKeypadField
                  id="watch-delete-pin"
                  label="Confirme o PIN atual para excluir"
                  value={deletePinInput}
                  onChange={(next) => {
                    setDeletePinInput(next);
                    if (deleteError) setDeleteError("");
                  }}
                  error={deleteError}
                  defaultShowKeypad
                  autoComplete="current-password"
                />
              </div>
            ) : deleteError ? (
              <p role="alert" className="mt-3 text-xs font-medium text-[var(--status-danger-text)]">
                {deleteError}
              </p>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingProfile(null)}
                className="min-h-12 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-card)] cursor-pointer"
              >
                Manter perfil
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteProfile()}
                className="min-h-12 rounded-[14px] bg-red-600 px-4 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? "Excluindo..." : "Excluir perfil"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
