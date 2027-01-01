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
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6 sm:pt-7">
      <div className="skeleton-shimmer h-36 rounded-3xl border border-[var(--border-subtle)]" />
      <div className="flex items-center gap-2 overflow-hidden">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="skeleton-shimmer h-10 w-24 shrink-0 rounded-full border border-[var(--border-subtle)]"
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--surface-card)]"
          >
            <div className="skeleton-shimmer aspect-[2/3] w-full" />
            <div className="space-y-2 p-3">
              <div className="skeleton-shimmer h-4 w-4/5 rounded-full" />
              <div className="skeleton-shimmer h-3 w-1/2 rounded-full" />
            </div>
          </div>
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
