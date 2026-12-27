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
        className="sticky top-0 z-30 h-14 border-b border-[var(--border-subtle)]"
        style={{ backgroundColor: "var(--surface-header)" }}
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <img
              src="/icon.svg?v=4"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 rounded-xl shadow-[0_6px_16px_-4px_rgba(0,102,255,0.5)] ring-1 ring-white/15 transition-transform group-hover:scale-105"
            />
            <span className="font-display text-base font-extrabold tracking-tight text-[var(--text-primary)]">
              Watch<span className="text-[#4d94ff]">Me</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <nav
              aria-label="Navegação principal"
              className="hidden items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 sm:flex"
            >
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-8 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all duration-150 ${
                      active
                        ? "bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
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
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <Link
                href="/perfil"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3.5 text-xs font-bold text-[var(--accent-primary-text)] transition hover:brightness-110"
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-w-[96px] truncate">{user.name}</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0066FF] px-4 text-xs font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Bottom Tab Bar flutuante em pílula Impact Mobile */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-sm rounded-full border border-[var(--border-strong)] p-1.5 shadow-[0_18px_42px_-12px_rgba(0,0,0,0.55)] sm:hidden"
        style={{ backgroundColor: "var(--surface-elevated)" }}
      >
        <div className="grid grid-cols-2 gap-1">
          {NAV_ITEMS.map(({ href, label, shortLabel, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[46px] items-center justify-center gap-2 rounded-full text-xs font-bold transition-all duration-150 active:scale-95 ${
                  active
                    ? "bg-[#0066FF] text-white shadow-[0_6px_16px_-4px_rgba(0,102,255,0.55)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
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
