"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Moon,
  Sun,
  User,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import type { SessionUser } from "@/lib/types";

type AuthMode = "login" | "register";

const AVATAR_COLORS = [
  { nome: "Azul", hex: "#0066FF" },
  { nome: "Esmeralda", hex: "#22C55E" },
  { nome: "Rosa", hex: "#F43F5E" },
  { nome: "Ciano", hex: "#0EA5E9" },
  { nome: "Âmbar", hex: "#F59E0B" },
  { nome: "Violeta", hex: "#8B5CF6" },
] as const;

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export default function LoginPage() {
  const router = useRouter();
  const { user, setUser, toast, theme, toggleTheme } = useApp();
  const isDark = theme === "dark";

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0].hex);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  }

  async function handleLogoutCurrent() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      toast("Você saiu da conta.", "info");
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (mode === "login") {
      if (!cleanEmail || !password) {
        setError("Preencha seu e-mail e sua senha para entrar.");
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        const data = (await res.json().catch(() => null)) as {
          user?: SessionUser;
          detail?: string;
        } | null;

        if (!res.ok || !data?.user) {
          setError(data?.detail || "E-mail ou senha inválidos.");
          return;
        }

        setUser(data.user);
        toast(`Bem-vindo de volta, ${data.user.name}!`, "success");
        router.replace("/");
        router.refresh();
      } catch {
        setError("Erro de conexão. Tente novamente.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError("Informe seu nome (mínimo de 2 caracteres).");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Informe um endereço de e-mail válido.");
      return;
    }
    if (password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não conferem.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          avatarColor,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: SessionUser;
        detail?: string;
      } | null;

      if (!res.ok || !data?.user) {
        setError(data?.detail || "Não foi possível criar sua conta.");
        return;
      }

      setUser(data.user);
      toast(`Conta criada! Bem-vindo, ${data.user.name}.`, "success");
      router.replace("/");
      router.refresh();
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#0066FF]/18 via-[#0066FF]/10 to-[#22C55E]/10 blur-3xl"
      />

      {/* Barra superior minimalista */}
      <div className="absolute inset-x-4 top-[max(0.85rem,env(safe-area-inset-top))] z-10 mx-auto flex max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Catálogo
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
          aria-label={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
          aria-pressed={isDark}
          className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all active:scale-95 cursor-pointer ${
            isDark
              ? "border-[#4d94ff]/35 bg-[#0066FF]/15 text-[#4d94ff]"
              : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          }`}
        >
          {isDark ? (
            <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-md pt-10">
        {/* Cabeçalho da Marca */}
        <header className="mb-6 flex flex-col items-center text-center">
          <img
            src="/icon.svg?v=4"
            alt=""
            aria-hidden="true"
            className="mb-3.5 h-14 w-14 rounded-2xl shadow-[0_12px_28px_-8px_rgba(0,102,255,0.55)] ring-1 ring-white/15"
          />
          <p className="font-mono text-[11px] font-bold tracking-[0.22em] text-[var(--accent-primary-text)] uppercase">
            Watch Me
          </p>
          <h1 className="font-display mt-1.5 text-balance text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[1.75rem]">
            {user
              ? `Conectado como ${user.name}`
              : mode === "login"
                ? "Entrar na sua conta"
                : "Criar sua conta"}
          </h1>
          <p className="mt-1.5 max-w-sm text-pretty text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
            {user
              ? "Sua sessão está ativa. Você pode continuar no catálogo ou trocar de conta."
              : mode === "login"
                ? "Acesse seu diário, notas, listas e avaliações da comunidade."
                : "Crie seu acesso pessoal com e-mail e senha para participar da comunidade."}
          </p>
        </header>

        {/* Estado já autenticado */}
        {user ? (
          <div className="media-card shimmer-top shimmer-blue rounded-3xl p-6 text-center">
            <div className="mx-auto flex flex-col items-center">
              <span
                className="font-display flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-extrabold text-white ring-2 ring-white/20"
                style={{ backgroundColor: user.avatarColor }}
              >
                {getInitials(user.name)}
              </span>
              <p className="font-display mt-3 text-base font-bold text-[var(--text-primary)]">
                {user.name}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {user.email || `@${user.username}`}
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href="/perfil"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0066FF] px-5 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff]"
              >
                Ir para meu Diário &amp; Listas
              </Link>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogoutCurrent}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-5 text-sm font-bold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {loggingOut ? "Saindo..." : "Sair e trocar de conta"}
              </button>
            </div>
          </div>
        ) : (
          /* Card de Autenticação (Entrar / Criar conta) */
          <div className="media-card shimmer-top shimmer-blue rounded-3xl p-5 sm:p-7">
            {/* Abas Entrar / Criar conta */}
            <div
              role="tablist"
              aria-label="Modo de acesso"
              className="mb-6 grid grid-cols-2 gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => switchMode("login")}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  mode === "login"
                    ? "bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Entrar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => switchMode("register")}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  mode === "register"
                    ? "bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Criar conta
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === "register" ? (
                <>
                  {/* Preview compacto + seletor de cor */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm ring-1 ring-white/20 transition-colors"
                        style={{ backgroundColor: avatarColor }}
                      >
                        {getInitials(name || "WM")}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                          {name.trim() || "Seu avatar"}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Escolha uma cor
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5" role="group" aria-label="Cor do avatar">
                      {AVATAR_COLORS.map((c) => {
                        const selected = avatarColor === c.hex;
                        return (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => setAvatarColor(c.hex)}
                            aria-label={`Cor ${c.nome}`}
                            aria-pressed={selected}
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-white transition-transform cursor-pointer ${
                              selected ? "scale-110 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--surface-subtle)]" : "opacity-75 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: c.hex }}
                          >
                            {selected ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Nome */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-name"
                      className="text-xs font-bold text-[var(--text-secondary)]"
                    >
                      Nome
                    </label>
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-name"
                        type="text"
                        value={name}
                        maxLength={50}
                        autoComplete="name"
                        placeholder="Como você quer aparecer"
                        onChange={(e) => {
                          setName(e.target.value);
                          if (error) setError("");
                        }}
                        className="h-12 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0066FF] focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              ) : null}

              {/* E-mail */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="text-xs font-bold text-[var(--text-secondary)]"
                >
                  E-mail
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    autoComplete="email"
                    placeholder="voce@exemplo.com"
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    className="h-12 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0066FF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Senha */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-bold text-[var(--text-secondary)]"
                >
                  Senha
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    placeholder={mode === "login" ? "Sua senha" : "Mínimo de 8 caracteres"}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError("");
                    }}
                    className="h-12 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pr-11 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0066FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirmar senha (apenas no cadastro) */}
              {mode === "register" ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-confirm-password"
                    className="text-xs font-bold text-[var(--text-secondary)]"
                  >
                    Confirmar senha
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      autoComplete="new-password"
                      placeholder="Repita sua senha"
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError("");
                      }}
                      className="h-12 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0066FF] focus:outline-none"
                    />
                  </div>
                </div>
              ) : null}

              {error ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--status-danger-text)]"
                >
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0066FF] px-6 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(0,102,255,0.65)] transition hover:bg-[#1a75ff] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? mode === "login"
                    ? "Entrando..."
                    : "Criando conta..."
                  : mode === "login"
                    ? "Entrar"
                    : "Criar conta"}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
