import { CatalogExplorer } from "@/components/catalog-explorer";
import { getCatalogByCategory } from "@/lib/catalog";

export default async function HomePage() {
  const { items, hasMore, liveSource } = await getCatalogByCategory("movie", "top_rated", 1);
  return (
    <CatalogExplorer
      initialItems={items}
      initialHasMore={hasMore}
      initialLiveSource={liveSource}
    />
  );
}
