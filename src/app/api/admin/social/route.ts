import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import { publishSocial } from "@/lib/social";

export async function GET() {
  const auth = await requirePermission("marketing.view");
  if (auth instanceof NextResponse) return auth;
  const posts = await prisma.socialPost.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { media: { select: { url: true, style: true, status: true } } } });
  const configured = {
    facebook: !!(process.env.FACEBOOK_PAGE_ID && process.env.FACEBOOK_PAGE_TOKEN),
    instagram: !!(process.env.INSTAGRAM_USER_ID && process.env.INSTAGRAM_TOKEN),
    tiktok: false,
  };
  return NextResponse.json({ posts, configured });
}

const createSchema = z.object({
  platform: z.enum(["instagram", "facebook", "tiktok"]),
  caption: z.string().min(1).max(2200),
  mediaAssetId: z.string().optional(),
  scheduledAt: z.string().datetime().optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  const d = parsed.data;
  const post = await prisma.socialPost.create({
    data: { platform: d.platform, caption: d.caption, mediaAssetId: d.mediaAssetId, scheduledAt: d.scheduledAt ? new Date(d.scheduledAt) : null, status: "DRAFT", createdById: auth.user.id },
  });
  return NextResponse.json({ post }, { status: 201 });
}

const actionSchema = z.object({ id: z.string(), action: z.enum(["approve", "unapprove", "publish", "delete"]) });

/** Flow: DRAFT → approve → APPROVED → publish → PUBLISHED | FAILED. Publishing an unapproved post (or one with unapproved media) is refused. */
export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const parsed = actionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  const { id, action } = parsed.data;
  const post = await prisma.socialPost.findUnique({ where: { id }, include: { media: true } });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "delete") { await prisma.socialPost.delete({ where: { id } }); return NextResponse.json({ ok: true }); }
  if (action === "approve") {
    if (post.media && post.media.status !== "APPROVED") return NextResponse.json({ error: "Attached media is not approved" }, { status: 400 });
    return NextResponse.json({ post: await prisma.socialPost.update({ where: { id }, data: { status: "APPROVED" } }) });
  }
  if (action === "unapprove") return NextResponse.json({ post: await prisma.socialPost.update({ where: { id }, data: { status: "DRAFT" } }) });

  if (post.status !== "APPROVED" && post.status !== "FAILED") return NextResponse.json({ error: "Post must be approved before publishing" }, { status: 400 });
  if (post.media && post.media.status !== "APPROVED") return NextResponse.json({ error: "Attached media is not approved" }, { status: 400 });
  const r = await publishSocial(post.platform, post.caption, post.media?.url);
  const updated = await prisma.socialPost.update({
    where: { id },
    data: r.ok ? { status: "PUBLISHED", externalId: r.externalId, error: null } : { status: "FAILED", error: r.error },
  });
  return NextResponse.json({ post: updated }, { status: r.ok ? 200 : 502 });
}
