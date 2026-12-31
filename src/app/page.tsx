import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CatalogExplorer } from "@/components/catalog-explorer";
import { getCatalogByCategory } from "@/lib/catalog";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

async function CatalogStream() {
  const { items, hasMore, liveSource } = await getCatalogByCategory("movie", "top_rated", 1);
  return (
    <CatalogExplorer
      initialItems={items}
      initialHasMore={hasMore}
      initialLiveSource={liveSource}
    />
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <div className="h-36 animate-pulse rounded-3xl bg-[var(--surface-card)]" />
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div
            key={idx}
            className="aspect-[2/3] animate-pulse rounded-2xl bg-[var(--surface-card)]"
          />
        ))}
      </div>
    </div>
  );
}

export default async function HomePage() {
  // Verificação stateless (0ms, sem consulta ao banco) — evita travar o TTFB
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token || !verifySessionToken(token)) {
    redirect("/login");
  }

  return (
    <Suspense fallback={<HomeSkeleton />}>
      <CatalogStream />
    </Suspense>
  );
}
