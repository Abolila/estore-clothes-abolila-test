import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/api-auth";

export async function GET() {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({ companies: [] });
}

export async function POST() {
  const auth = await requirePermission("settings.edit");
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(
    { error: "Delivery company records are not configured on this schema yet." },
    { status: 501 },
  );
}