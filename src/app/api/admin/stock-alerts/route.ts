import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;
  const status = request.nextUrl.searchParams.get("status") || undefined;
  const rows = await prisma.stockAlert.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      product: {
        select: {
          slug: true,
          translations: { select: { locale: true, name: true } },
        },
      },
    },
  });
  return NextResponse.json({ alerts: rows });
}

const patch = z.object({
  id: z.string(),
  status: z.enum(["OPEN", "NOTIFIED", "CLOSED"]),
});

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("orders.update");
  if (auth instanceof NextResponse) return auth;
  const parsed = patch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  const row = await prisma.stockAlert.findUnique({ where: { id: parsed.data.id } });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await prisma.stockAlert.update({
    where: { id: row.id },
    data: { status: parsed.data.status },
  });
  return NextResponse.json({ id: updated.id, status: updated.status });
}
