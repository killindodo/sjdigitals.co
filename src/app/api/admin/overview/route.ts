import { NextResponse } from "next/server";
import { isRequestAdminAuthorized } from "@/lib/adminAuth";
import { getSiteConfig, getTotalViews, listLeads } from "@/lib/studioDb";
import { PORTFOLIO_ITEMS } from "@/data/portfolio";

export async function GET(request: Request): Promise<Response> {
  if (!isRequestAdminAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Please log in to Studio Admin." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const [totalViews, leads, config] = await Promise.all([
    getTotalViews(),
    listLeads(200),
    getSiteConfig(),
  ]);

  const stats = {
    totalViews,
    totalLeads: leads.length,
    newLeads: leads.filter((l) => l.status === "new").length,
    calledLeads: leads.filter((l) => l.status === "called").length,
    convertedLeads: leads.filter((l) => l.status === "converted").length,
  };

  const portfolioCatalog = PORTFOLIO_ITEMS.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    mediaType: item.mediaType,
  }));

  return NextResponse.json(
    {
      ok: true,
      stats,
      leads,
      config,
      portfolioCatalog,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
