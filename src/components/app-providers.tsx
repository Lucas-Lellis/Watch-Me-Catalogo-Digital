"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type { LogStatus, MediaLogDto, MediaType, SessionUser } from "@/lib/types";

export interface UserLogSummary {
  id?: string;
  mediaType?: MediaType;
  externalId?: string;
  titleSnapshot?: string;
  posterSnapshot?: string | null;
  status: LogStatus;
  rating: number | null;
  review?: string | null;
  isFavorite: boolean;
  progressCurrent?: number;
  progressTotal?: number | null;
  updatedAt?: string;
}

export function getUserLogKey(mediaType: MediaType, externalId: string): string {
  return `${mediaType}:${externalId}`;
}

type Theme = "dark" | "light";
type ToastType = "success" | "error" | "info";
interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  user: SessionUser | null;
  loadingUser: boolean;
  refreshUser: () => Promise<void>;
  setUser: (user: SessionUser | null) => void;
  userLogs: Record<string, UserLogSummary>;
  upsertUserLog: (mediaType: MediaType, externalId: string, summary: UserLogSummary) => void;
  removeUserLog: (mediaType: MediaType, externalId: string) => void;
  toast: (message: string, type?: ToastType) => void;
}

const AppContext = createContext<AppContextValue>({
  theme: "dark",
  toggleTheme: () => {},
  user: null,
  loadingUser: true,
  refreshUser: async () => {},
  setUser: () => {},
  userLogs: {},
  upsertUserLog: () => {},
  removeUserLog: () => {},
  toast: () => {},
});

export function useApp() {
  return useContext(AppContext);
}

const THEME_KEY = "catalogo_midia_tema";

export function AppProviders({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [userLogs, setUserLogs] = useState<Record<string, UserLogSummary>>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: SessionUser | null };
        setUser(data.user ?? null);
      }
    } catch {
      // noop
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      const isDark = saved ? saved === "dark" : true;
      setTheme(isDark ? "dark" : "light");
      document.documentElement.classList.toggle("dark", isDark);
    } catch {
      // noop
    }
    void refreshUser();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, [refreshUser]);

  const toggleTheme = useCallback(() => {
    const isDarkNow =
      typeof document !== "undefined"
        ? document.documentElement.classList.contains("dark")
        : true;
    const next: Theme = isDarkNow ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // noop
    }
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", next === "dark");
    }
    setTheme(next);
  }, []);

  const toast = useCallback((message: string, type: ToastType = "success") => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setUserLogs({});
      return;
    }
    let active = true;
    fetch("/api/logs", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { logs?: MediaLogDto[] } | null) => {
        if (!active || !data?.logs) return;
        const next: Record<string, UserLogSummary> = {};
        for (const log of data.logs) {
          next[getUserLogKey(log.mediaType, log.externalId)] = {
            id: log.id,
            mediaType: log.mediaType,
            externalId: log.externalId,
            titleSnapshot: log.titleSnapshot,
            posterSnapshot: log.posterSnapshot,
            status: log.status,
            rating: log.rating,
            review: log.review,
            isFavorite: log.isFavorite,
            progressCurrent: log.progressCurrent ?? 0,
            progressTotal: log.progressTotal ?? null,
            updatedAt: log.updatedAt,
          };
        }
        setUserLogs(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user?.id]);

  const upsertUserLog = useCallback(
    (mediaType: MediaType, externalId: string, summary: UserLogSummary) => {
      setUserLogs((prev) => ({
        ...prev,
        [getUserLogKey(mediaType, externalId)]: summary,
      }));
    },
    []
  );

  const removeUserLog = useCallback((mediaType: MediaType, externalId: string) => {
    setUserLogs((prev) => {
      const key = getUserLogKey(mediaType, externalId);
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }, []);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      user,
      loadingUser,
      refreshUser,
      setUser,
      userLogs,
      upsertUserLog,
      removeUserLog,
      toast,
    }),
    [theme, toggleTheme, user, loadingUser, refreshUser, userLogs, upsertUserLog, removeUserLog, toast]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-20 z-50 flex flex-col gap-2 sm:bottom-5"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)]/95 px-4 py-3 text-xs font-semibold text-[var(--text-primary)] shadow-xl backdrop-blur-xl"
          >
            {t.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-success-text)]" />
            ) : t.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--status-danger-text)]" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-[var(--accent-primary-text)]" />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Fechar notificação"
              className="ml-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
