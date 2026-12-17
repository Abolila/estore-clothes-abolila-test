import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/api-auth";

/** Courier settlements require delivery-company models; returns empty until configured. */
export async function GET() {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({ settlements: [] });
}

export async function POST() {
  const auth = await requirePermission("orders.update");
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(
    { error: "Courier settlements are not configured on this database schema yet." },
    { status: 501 },
  );
}