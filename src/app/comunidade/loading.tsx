export default function CommunityLoading() {
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 sm:px-6">
      <div className="h-36 animate-pulse rounded-3xl bg-[var(--surface-subtle)]" />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-3xl bg-[var(--surface-subtle)]"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-3xl bg-[var(--surface-subtle)]" />
      </div>
    </main>
  );
}
