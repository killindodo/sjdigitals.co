import { NextResponse, connection } from "next/server";
import { getTotalViews, incrementAndGetViews } from "@/lib/studioDb";

export async function GET(): Promise<Response> {
  await connection();
  const totalViews = getTotalViews();
  return NextResponse.json(
    { ok: true, totalViews },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(): Promise<Response> {
  const totalViews = incrementAndGetViews();
  return NextResponse.json(
    { ok: true, totalViews },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
