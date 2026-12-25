import { NextResponse } from "next/server";
import { z } from "zod";
import { isRequestAdminAuthorized, isSameOriginRequest } from "@/lib/adminAuth";
import { deleteLead, updateLeadStatus } from "@/lib/studioDb";

const PatchLeadSchema = z.object({
  status: z.enum(["new", "called", "converted", "archived"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Forbidden cross-origin request." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isRequestAdminAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json(
      { ok: false, error: "Invalid lead ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = PatchLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid lead status." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const updated = await updateLeadStatus(id, parsed.data.status);
  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Lead not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ok: true, id, status: parsed.data.status },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Forbidden cross-origin request." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isRequestAdminAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json(
      { ok: false, error: "Invalid lead ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const removed = await deleteLead(id);
  if (!removed) {
    return NextResponse.json(
      { ok: false, error: "Lead not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ok: true, id, deleted: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
