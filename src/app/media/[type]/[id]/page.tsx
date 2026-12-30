import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  Film,
  Gamepad2,
  Sparkles,
  Star,
  Tv,
  Tv2,
} from "lucide-react";
import { LogDrawer } from "@/components/log-drawer";
import { MediaCommunitySection } from "@/components/media-community-section";
import { getJikanAnimeDetail } from "@/lib/anime";
import { getOpenLibraryBookDetail } from "@/lib/books";
import { getConsensusBadgeClass } from "@/lib/community-ratings";
import { getRawgGameDetail } from "@/lib/rawg";
import { getSessionUser } from "@/lib/server/auth";
import { getMediaCommunityBreakdown } from "@/lib/server/community";
import { getTmdbMediaDetail } from "@/lib/tmdb";
import { getMediaTypeLabel } from "@/lib/types";

export default async function MediaDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  if (
    type !== "movie" &&
    type !== "tv" &&
    type !== "anime" &&
    type !== "game" &&
    type !== "book"
  ) {
    notFound();
  }

  const detail =
    type === "game"
      ? await getRawgGameDetail(id)
      : type === "book"
        ? await getOpenLibraryBookDetail(id)
        : type === "anime"
          ? await getJikanAnimeDetail(id)
          : await getTmdbMediaDetail(type, id);

  if (!detail) {
    notFound();
  }

  const viewer = await getSessionUser();
  const community = await getMediaCommunityBreakdown({
    mediaType: detail.mediaType,
    externalId: detail.externalId,
    apiRating: detail.rating,
    viewerUserId: viewer?.id ?? null,
  });

  const displayRating = community.weightedRating ?? detail.rating;
  const sourceLabel =
    detail.source === "rawg"
      ? "RAWG / Metacritic"
      : detail.source === "openlibrary"
        ? "Open Library"
        : detail.source === "anilist"
          ? "AniList"
          : detail.source === "jikan"
            ? "MyAnimeList"
            : detail.source === "tmdb"
              ? "TMDB"
              : "Catálogo";

  const TypeIcon =
    type === "movie"
      ? Film
      : type === "tv"
        ? Tv
        : type === "anime"
          ? Sparkles
          : type === "game"
            ? Gamepad2
            : BookOpen;
  const providerHeading =
    type === "game"
      ? "Onde Jogar / Lojas"
      : type === "book"
        ? "Onde Ler / Comprar (Brasil)"
        : "Onde Assistir (Brasil)";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Voltar ao catálogo
      </Link>

      {/* Hero Backdrop + Metadados */}
      <section className="media-hero relative overflow-hidden rounded-[20px] p-5 text-white sm:p-7">
        {detail.backdropUrl ? (
          <>
            <img
              src={detail.backdropUrl}
              alt=""
              aria-hidden="true"
              className="hero-backdrop pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center opacity-35"
            />
            <div
              aria-hidden="true"
              className="hero-backdrop pointer-events-none absolute inset-0 z-0 bg-gradient-to-t from-[#070d1b] via-[#070d1b]/75 to-[#070d1b]/35"
            />
          </>
        ) : null}

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row">
          {detail.posterUrl ? (
            <img
              src={detail.posterUrl}
              alt={detail.title}
              className="h-64 w-44 shrink-0 self-center rounded-2xl object-cover shadow-2xl ring-1 ring-white/20 sm:self-start"
            />
          ) : null}

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold text-sky-200 backdrop-blur-md">
                <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {getMediaTypeLabel(detail.mediaType)}
              </span>
              {displayRating !== null ? (
                <span
                  title={
                    community.communityVotes > 0
                      ? `Média ponderada: ${community.communityVotes} voto(s) da comunidade + ${sourceLabel}`
                      : `Nota ${sourceLabel}`
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-3 py-1 font-mono text-xs font-bold tabular-nums text-emerald-300"
                >
                  <Star className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" />
                  {displayRating.toFixed(1)} / 10
                  {community.communityVotes > 0 ? (
                    <span className="ml-0.5 text-[10px] font-semibold text-emerald-200/90">
                      · {community.communityVotes} {community.communityVotes === 1 ? "voto" : "votos"}
                    </span>
                  ) : null}
                </span>
              ) : null}
              {community.consensus ? (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${getConsensusBadgeClass(
                    community.consensus
                  )}`}
                >
                  {community.consensus.label}
                </span>
              ) : null}
              {detail.year ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-200">
                  <Calendar className="h-3 w-3" />
                  {detail.year}
                </span>
              ) : null}
              {detail.runtimeMinutes ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-200">
                  <Clock className="h-3 w-3" />
                  {detail.runtimeMinutes} min
                </span>
              ) : null}
              {detail.seasonsCount ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-xs tabular-nums text-slate-200">
                  {detail.seasonsCount}{" "}
                  {type === "anime"
                    ? detail.seasonsCount === 1
                      ? "episódio"
                      : "episódios"
                    : detail.seasonsCount === 1
                      ? "temporada"
                      : "temporadas"}
                </span>
              ) : null}
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                {detail.title}
              </h1>
              {detail.tagline ? (
                <p className="mt-1 text-xs italic text-slate-300 sm:text-sm">
                  &ldquo;{detail.tagline}&rdquo;
                </p>
              ) : null}
            </div>

            {detail.genres.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {detail.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-xs font-medium text-slate-200"
                  >
                    {g}
                  </span>
                ))}
              </div>
            ) : null}

            {detail.overview ? (
              <p className="max-w-3xl text-sm leading-relaxed text-slate-200/95">
                {detail.overview}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        {/* Coluna Esquerda: Onde Assistir/Jogar + Elenco/Estúdios */}
        <div className="space-y-6">
          <section className="media-card shimmer-top shimmer-emerald rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Tv2 className="h-4 w-4 text-[var(--status-success-text)]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {providerHeading}
              </h2>
            </div>

            {detail.watchProviders.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Nenhum provedor listado no momento para o Brasil.
              </p>
            ) : (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {detail.watchProviders.map((p) => {
                  const typeLabel =
                    p.type === "stream"
                      ? "Streaming"
                      : p.type === "rent"
                        ? "Alugar"
                        : p.type === "buy"
                          ? "Comprar"
                          : "Loja";
                  const inner = (
                    <span className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-primary-border)]">
                      {p.logoUrl ? (
                        <img
                          src={p.logoUrl}
                          alt=""
                          className="h-5 w-5 rounded-md object-cover"
                        />
                      ) : null}
                      <span>{p.name}</span>
                      <span className="rounded-full bg-[var(--surface-card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                        {typeLabel}
                      </span>
                      {p.url ? <ExternalLink className="h-3 w-3 text-[var(--text-muted)]" /> : null}
                    </span>
                  );
                  return p.url ? (
                    <a
                      key={`${p.id}-${p.type}`}
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {inner}
                    </a>
                  ) : (
                    <div key={`${p.id}-${p.type}`}>{inner}</div>
                  );
                })}
              </div>
            )}

            {detail.platforms && detail.platforms.length > 0 ? (
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Plataformas
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {detail.platforms.map((pl) => (
                    <span
                      key={pl}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {pl}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {detail.castOrStudios.length > 0 ? (
            <section className="media-card shimmer-top shimmer-blue rounded-2xl p-5">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {type === "game"
                  ? "Estúdios & Publicadoras"
                  : type === "book"
                    ? "Autoria"
                    : "Direção & Elenco"}
              </h2>
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {detail.castOrStudios.map((person) => {
                  const content = (
                    <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/75 p-2.5 transition hover:border-[var(--accent-primary-border)]">
                      {person.imageUrl ? (
                        <img
                          src={person.imageUrl}
                          alt={person.name}
                          className="h-10 w-10 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] font-display text-sm font-bold text-[var(--accent-primary-text)]">
                          {person.name.charAt(0)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                          {person.name}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">{person.role}</p>
                      </div>
                    </div>
                  );
                  return person.isPersonLink ? (
                    <Link key={`${person.id}-${person.role}`} href={`/person/${person.id}`}>
                      {content}
                    </Link>
                  ) : (
                    <div key={`${person.id}-${person.role}`}>{content}</div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <MediaCommunitySection initialData={community} sourceLabel={sourceLabel} />
        </div>

        {/* Coluna Direita: Diário & Avaliação (Letterboxd) */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <LogDrawer
            mediaType={detail.mediaType}
            externalId={detail.externalId}
            titleSnapshot={detail.title}
            posterSnapshot={detail.posterUrl}
          />
        </div>
      </div>
    </main>
  );
}
