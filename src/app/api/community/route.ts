import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/auth";
import { getCommunityHubData } from "@/lib/server/community";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  const data = await getCommunityHubData(user?.id ?? null);
  return NextResponse.json(data);
}
