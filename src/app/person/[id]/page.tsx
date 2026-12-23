import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, User } from "lucide-react";
import { LogDrawer } from "@/components/log-drawer";
import { MediaCard } from "@/components/media-card";
import { getTmdbPersonDetail } from "@/lib/tmdb";

function formatBirthdayBr(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const person = await getTmdbPersonDetail(id);
  if (!person) notFound();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Voltar ao catálogo
      </Link>

      <section className="media-hero rounded-[20px] p-5 text-white sm:p-7">
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row">
          {person.profileUrl ? (
            <img
              src={person.profileUrl}
              alt={person.name}
              className="h-56 w-40 shrink-0 self-center rounded-2xl object-cover shadow-2xl ring-1 ring-white/20 sm:self-start"
            />
          ) : (
            <div className="flex h-56 w-40 shrink-0 items-center justify-center self-center rounded-2xl bg-white/10">
              <User className="h-12 w-12 text-slate-300" />
            </div>
          )}

          <div className="flex-1 space-y-3">
            <span className="inline-flex items-center rounded-full border border-fuchsia-300/35 bg-purple-600/30 px-3 py-1 text-xs font-bold text-fuchsia-100">
              {person.knownForDepartment}
            </span>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-4xl">
              {person.name}
            </h1>
            <div className="flex flex-wrap gap-3 text-xs text-slate-300">
              {person.birthday ? (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatBirthdayBr(person.birthday)}
                </span>
              ) : null}
              {person.placeOfBirth ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {person.placeOfBirth}
                </span>
              ) : null}
            </div>
            {person.biography ? (
              <p className="max-w-3xl text-sm leading-relaxed text-slate-200/95">
                {person.biography}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Filmografia ordenada por avaliação
          </h2>
          {person.credits.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Nenhum título encontrado para esta pessoa.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {person.credits.map((item) => (
                <MediaCard key={`${item.mediaType}:${item.externalId}`} item={item} />
              ))}
            </div>
          )}
        </section>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <LogDrawer
            mediaType="person"
            externalId={person.externalId}
            titleSnapshot={person.name}
            posterSnapshot={person.profileUrl}
          />
        </div>
      </div>
    </main>
  );
}
