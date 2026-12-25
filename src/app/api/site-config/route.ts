import { NextResponse, connection } from "next/server";
import { getSiteConfig, getTotalViews } from "@/lib/studioDb";

export async function GET(): Promise<Response> {
  await connection();
  const [config, totalViews] = await Promise.all([
    getSiteConfig(),
    getTotalViews(),
  ]);
  return NextResponse.json(
    { ok: true, config, totalViews },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
