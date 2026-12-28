"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "watchme_pwa_install_dismissed";

export function PwaRegister() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => reg.update().catch(() => undefined))
        .catch(() => {});
    }

    const dismissed =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(DISMISSED_KEY) === "1";

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      if (!dismissed) {
        setShowBanner(true);
      }
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowBanner(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if ((pathname !== "/login" && pathname !== "/") || !showBanner || !deferredPrompt) {
    return null;
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowBanner(false);
  }

  function handleDismiss() {
    window.sessionStorage.setItem(DISMISSED_KEY, "1");
    setShowBanner(false);
  }

  return (
    <div className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto max-w-md px-4">
      <div className="media-card shimmer-top shimmer-blue flex items-center justify-between gap-3 rounded-3xl border border-[var(--accent-primary-border)] px-4 py-3 shadow-2xl">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[var(--text-primary)]">
            Instalar WatchMe
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Use em tela cheia como app nativo no celular.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#0066FF] px-4 text-sm font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(0,102,255,0.6)] transition hover:bg-[#1a75ff] active:scale-95 cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Instalar
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dispensar instalação"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
