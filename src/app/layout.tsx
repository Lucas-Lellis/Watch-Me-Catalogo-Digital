import type { Metadata, Viewport } from "next";
import { Barlow, JetBrains_Mono } from "next/font/google";
import { AppProviders } from "@/components/app-providers";
import { AppNav } from "@/components/app-nav";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  variable: "--font-barlow",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Watch Me",
    template: "%s · Watch Me",
  },
  applicationName: "Watch Me",
  description:
    "Catálogo unificado estilo JustWatch + Diário estilo Letterboxd para Filmes, Séries, Jogos, Atores e Diretores.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Watch Me",
  },
  icons: {
    icon: [
      { url: "/icon.svg?v=4", type: "image/svg+xml" },
      { url: "/icons/icon-192.png?v=4", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png?v=4", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png?v=4", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#090b0e",
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('catalogo_midia_tema');
    var isDark = saved ? saved === 'dark' : true;
    document.documentElement.classList.toggle('dark', isDark);
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`dark ${barlow.variable} ${jetBrainsMono.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://ghost-hub-three.vercel.app" />
        <link rel="prefetch" href="https://ghost-hub-three.vercel.app" />
        <link rel="preconnect" href="https://image.tmdb.org" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://s4.anilist.co" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://media.rawg.io" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://covers.openlibrary.org" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <AppProviders>
          <AppNav />
          <div className="pb-24 sm:pb-12">{children}</div>
          <PwaRegister />
        </AppProviders>
      </body>
    </html>
  );
}
