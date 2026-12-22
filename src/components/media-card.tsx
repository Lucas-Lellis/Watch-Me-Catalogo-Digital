import Link from "next/link";
import { BookOpen, Film, Gamepad2, Star, Tv, User } from "lucide-react";
import { getMediaTypeLabel, type UnifiedMediaItem } from "@/lib/types";

export function MediaCard({ item }: { item: UnifiedMediaItem }) {
  const href =
    item.mediaType === "person"
      ? `/person/${item.externalId}`
      : `/media/${item.mediaType}/${item.externalId}`;

  const TypeIcon =
    item.mediaType === "movie"
      ? Film
      : item.mediaType === "tv"
        ? Tv
        : item.mediaType === "game"
          ? Gamepad2
          : item.mediaType === "book"
            ? BookOpen
            : User;

  const shimmerClass =
    item.mediaType === "movie"
      ? "shimmer-blue"
      : item.mediaType === "tv"
        ? "shimmer-purple"
        : item.mediaType === "game"
          ? "shimmer-emerald"
          : item.mediaType === "book"
            ? "shimmer-amber"
            : "shimmer-cyan";

  const badgeToneClass =
    item.mediaType === "movie"
      ? "border-sky-400/35 text-sky-200"
      : item.mediaType === "tv"
        ? "border-purple-400/35 text-purple-200"
        : item.mediaType === "game"
          ? "border-emerald-400/35 text-emerald-200"
          : item.mediaType === "book"
            ? "border-amber-400/40 text-amber-200"
            : "border-cyan-400/35 text-cyan-200";

  return (
    <Link
      href={href}
      className={`media-card media-card-interactive shimmer-top ${shimmerClass} group flex flex-col overflow-hidden rounded-[20px]`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--surface-subtle)]">
        {item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <TypeIcon className="h-10 w-10 opacity-40" aria-hidden="true" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/92 via-black/40 to-transparent" />

        {item.rating !== null ? (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-black/75 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)] backdrop-blur-md">
            <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" aria-hidden="true" />
            {item.rating.toFixed(1)}
          </span>
        ) : null}

        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border bg-black/75 px-2 py-0.5 text-[10px] font-bold backdrop-blur-md ${badgeToneClass}`}
        >
          <TypeIcon className="h-3 w-3" aria-hidden="true" />
          {item.subtitle || getMediaTypeLabel(item.mediaType)}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <h3 className="font-display line-clamp-2 text-sm font-bold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)]">
            {item.title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            {item.year ? <span className="font-mono tabular-nums">{item.year}</span> : null}
            {item.genres[0] ? (
              <>
                {item.year ? <span aria-hidden="true">·</span> : null}
                <span className="truncate">{item.genres[0]}</span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
