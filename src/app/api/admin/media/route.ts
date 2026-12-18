import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import { mediaStyles } from "@/config/store.config";

/** Approval queue for AI/uploaded media. Nothing is public (Lookbook / social) until APPROVED. */
export async function GET(request: NextRequest) {
  const auth = await requirePermission("marketing.view");
  if (auth instanceof NextResponse) return auth;
  const status = request.nextUrl.searchParams.get("status") || undefined;
  const assets = await prisma.mediaAsset.findMany({ where: status ? { status } : undefined, orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json({ assets, styles: mediaStyles });
}

const createSchema = z.object({
  productId: z.string().optional(),
  style: z.string().min(1),
  kind: z.enum(["IMAGE", "VIDEO"]).default("IMAGE"),
  prompt: z.string().min(3).max(2000).optional(),
  url: z.string().max(500).optional(), // an already-generated/uploaded file; otherwise stays a pending request
  sourceUrl: z.string().max(500).optional(),
  model: z.string().max(100).optional(),
  seed: z.string().max(50).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  const d = parsed.data;
  const preset = mediaStyles.find((m) => m.style === d.style);
  const asset = await prisma.mediaAsset.create({
    data: { ...d, prompt: d.prompt ?? preset?.prompt ?? "", kind: d.kind ?? preset?.kind ?? "IMAGE", status: "PENDING", createdById: auth.user.id },
  });
  return NextResponse.json({ asset }, { status: 201 });
}

const patchSchema = z.object({ id: z.string(), status: z.enum(["APPROVED", "REJECTED", "PENDING"]), note: z.string().max(500).optional() });

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  const cur = await prisma.mediaAsset.findUnique({ where: { id: parsed.data.id } });
  if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (parsed.data.status === "APPROVED" && !cur.url) return NextResponse.json({ error: "Cannot approve an asset without a generated file" }, { status: 400 });
  const asset = await prisma.mediaAsset.update({
    where: { id: cur.id },
    data: { status: parsed.data.status, note: parsed.data.note, reviewedById: auth.user.id, reviewedAt: new Date() },
  });
  return NextResponse.json({ asset });
}

export async function DELETE(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await prisma.socialPost.updateMany({ where: { mediaAssetId: id }, data: { mediaAssetId: null } });
  await prisma.mediaAsset.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
