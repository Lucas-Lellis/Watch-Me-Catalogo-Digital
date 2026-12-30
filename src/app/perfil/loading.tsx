export default function ProfileLoading() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6">
      <div className="h-32 animate-pulse rounded-3xl bg-[var(--surface-subtle)]" />
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-3xl bg-[var(--surface-subtle)]"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-3xl bg-[var(--surface-subtle)]" />
    </main>
  );
}
