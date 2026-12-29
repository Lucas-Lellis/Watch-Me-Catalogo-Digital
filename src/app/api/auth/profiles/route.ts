import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { detail: "Autenticação necessária." },
      { status: 401 }
    );
  }

  return NextResponse.json({ profiles: [user] }, { status: 200 });
}
