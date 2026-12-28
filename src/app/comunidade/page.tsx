import { CommunityHub } from "@/components/community-hub";
import { getSessionUser } from "@/lib/server/auth";
import { getCommunityHubData } from "@/lib/server/community";

export const dynamic = "force-dynamic";

export default async function ComunidadePage() {
  const user = await getSessionUser();
  const initialData = await getCommunityHubData(user?.id ?? null);
  return <CommunityHub initialData={initialData} />;
}
