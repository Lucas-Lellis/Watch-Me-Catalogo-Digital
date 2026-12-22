"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Compass,
  LogIn,
  Moon,
  Sun,
  User,
} from "lucide-react";
import { useApp } from "@/components/app-providers";

const NAV_ITEMS = [
  { href: "/", label: "Explorar", icon: Compass },
  { href: "/perfil", label: "Diário & Listas", shortLabel: "Diário", icon: Bookmark },
];

export function AppNav() {
  const pathname = usePathname() || "/";
  const { theme, toggleTheme, user } = useApp();
  const isDark = theme === "dark";

  if (pathname === "/login") {
    return null;
  }

  return (
    <>
      <header
        className="sticky top-0 z-30 h-16 border-b border-[var(--border-subtle)] backdrop-blur-xl"
        style={{ backgroundColor: "var(--surface-header)" }}
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <img
              src="/icon.svg"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 rounded-xl shadow-[0_4px_14px_rgba(37,99,235,0.35)] ring-1 ring-white/15 transition-transform group-hover:scale-105"
            />
            <span className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
              Watch Me
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <nav
              aria-label="Navegação principal"
              className="hidden items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/75 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl sm:flex"
            >
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      active
                        ? "bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#5B21B6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-4px_rgba(37,99,235,0.52)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-card)]/85 hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Mudar para modo claro" : "Mudar para modo escuro"}
              title={isDark ? "Modo claro" : "Modo escuro"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <Link
                href="/perfil"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft)] px-3 text-xs font-bold text-[var(--accent-purple-text)] transition hover:brightness-110"
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-w-[96px] truncate">{user.name}</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#3B82F6] to-[#2563EB] px-3.5 text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-4px_rgba(37,99,235,0.5)] transition hover:brightness-110"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Bottom Tab Bar flutuante Mobile */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-3 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-30 rounded-2xl border border-[var(--border-subtle)] px-1.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_16px_38px_-10px_rgba(15,23,42,0.38)] backdrop-blur-xl sm:hidden"
        style={{ backgroundColor: "var(--surface-header)" }}
      >
        <div className="mx-auto grid max-w-md grid-cols-2 gap-1">
          {NAV_ITEMS.map(({ href, label, shortLabel, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-all duration-150 active:scale-95 ${
                  active
                    ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 h-[2.5px] w-8 rounded-full bg-gradient-to-r from-[#2563EB] to-[#800080]"
                  />
                ) : null}
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{shortLabel ?? label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
