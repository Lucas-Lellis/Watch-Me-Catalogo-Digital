import { redirect } from "next/navigation";
import { CatalogExplorer } from "@/components/catalog-explorer";
import { getCatalogByCategory } from "@/lib/catalog";
import { getSessionUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { items, hasMore, liveSource } = await getCatalogByCategory("movie", "top_rated", 1);
  return (
    <CatalogExplorer
      initialItems={items}
      initialHasMore={hasMore}
      initialLiveSource={liveSource}
    />
  );
}
