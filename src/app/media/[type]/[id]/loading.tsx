export default function MediaDetailLoading() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6">
      <div className="h-4 w-32 animate-pulse rounded-full bg-[var(--surface-subtle)]" />
      <div className="h-72 animate-pulse rounded-[20px] bg-[var(--surface-subtle)] sm:h-80" />
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
          <div className="h-52 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
      </div>
    </main>
  );
}
