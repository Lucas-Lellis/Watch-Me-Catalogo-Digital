import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Watch Me",
    short_name: "Watch Me",
    description:
      "Catálogo unificado estilo JustWatch + Diário estilo Letterboxd para Filmes, Séries, Jogos e Pessoas.",
    start_url: "/",
    display: "standalone",
    background_color: "#090b0e",
    theme_color: "#0066ff",
    lang: "pt-BR",
    icons: [
      {
        src: "/icons/icon-192.png?v=4",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png?v=4",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.svg?v=4",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
