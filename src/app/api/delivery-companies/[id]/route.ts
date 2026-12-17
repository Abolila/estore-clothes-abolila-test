// @ts-nocheck
import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/api-auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(_req: Request, _context: Ctx) {
  const auth = await requirePermission("settings.edit");
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({ error: "Not configured" }, { status: 501 });
}