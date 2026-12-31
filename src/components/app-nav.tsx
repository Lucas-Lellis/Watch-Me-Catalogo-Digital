"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Compass,
  Ghost,
  LogIn,
  Moon,
  Sun,
  Users,
} from "lucide-react";
import { useApp } from "@/components/app-providers";

const CORE_NAV_ITEMS = [
  { href: "/", label: "Explorar", shortLabel: "Explorar", icon: Compass },
  { href: "/comunidade", label: "Comunidade", shortLabel: "Social", icon: Users },
  { href: "/perfil", label: "Diário & Listas", shortLabel: "Diário", icon: Bookmark },
];

export function AppNav() {
  const pathname = usePathname() || "/";
  const { theme, toggleTheme, user, loadingUser } = useApp();
  const isDark = theme === "dark";

  if (pathname === "/login") {
    return null;
  }

  return (
    <>
      <header
        className="sticky top-0 z-30 h-14 border-b border-[var(--border-subtle)]"
        style={{ backgroundColor: "var(--surface-header)" }}
      >
        <div className="relative mx-auto flex h-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5 rounded-full py-1">
            <img
              src="/icon.svg?v=4"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 rounded-xl shadow-[0_6px_16px_-4px_rgba(0,102,255,0.45)] ring-1 ring-white/15 transition-transform duration-150 group-hover:scale-[1.04]"
            />
            <span className="font-display text-[15px] font-extrabold tracking-[-0.025em] text-[var(--text-primary)] sm:text-base">
              Watch<span className="text-[#4d94ff]">Me</span>
            </span>
          </Link>

          {/* Navegação Desktop em pílula centralizada */}
          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 md:absolute md:left-1/2 md:flex md:-translate-x-1/2"
          >
            {CORE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold whitespace-nowrap transition-all duration-150 ${
                    active
                      ? "bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? "text-white" : "text-[var(--text-muted)]"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {!loadingUser ? (
              user ? (
                <Link
                  href="/perfil"
                  title={`Conta: ${user.name}`}
                  className="hidden h-9 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] pr-3 pl-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] sm:inline-flex"
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: user.avatarColor }}
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[100px] truncate">{user.name.split(" ")[0]}</span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0066FF] px-3.5 text-xs font-bold text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)] transition hover:bg-[#1a75ff]"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Entrar</span>
                </Link>
              )
            ) : null}

            <a
              href="https://ghost-hub-three.vercel.app"
              title="Voltar para o Ghost-Hub"
              aria-label="Voltar para o Ghost-Hub"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] transition-all hover:border-[#0066FF]/50 hover:bg-[#0066FF]/10 hover:text-[#4d94ff] active:scale-95"
            >
              <Ghost className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
              title={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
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
        </div>
      </header>

      {/* Bottom Tab Bar flutuante em pílula Impact Mobile */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-full border border-[var(--border-strong)] p-1.5 shadow-[0_18px_42px_-12px_rgba(0,0,0,0.55)] md:hidden"
        style={{ backgroundColor: "var(--surface-header)" }}
      >
        <div className={`grid gap-1 ${user ? "grid-cols-3" : "grid-cols-4"}`}>
          {CORE_NAV_ITEMS.map(({ href, label, shortLabel, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[46px] items-center justify-center gap-1.5 rounded-full text-[11px] font-bold transition-all duration-150 active:scale-95 ${
                  active
                    ? "bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{shortLabel ?? label}</span>
              </Link>
            );
          })}
          {!user ? (
            <Link
              href="/login"
              className="relative flex min-h-[46px] items-center justify-center gap-1.5 rounded-full text-[11px] font-bold text-[var(--accent-primary-text)] transition-all duration-150 hover:bg-[var(--surface-subtle)] active:scale-95"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Entrar</span>
            </Link>
          ) : null}
        </div>
      </nav>
    </>
  );
}
