import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import { checkRateLimit } from "@/lib/rate-limit";

const VALID_ACTIONS = [
  "view_product",
  "add_to_cart",
  "start_checkout",
  "complete_order",
  "cancel_order",
] as const;

type ActivityAction = (typeof VALID_ACTIONS)[number];

const SESSION_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const MAX_METADATA_BYTES = 4096;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, action, productId, orderId, metadata } = body;

    if (!sessionId || typeof sessionId !== "string" || !SESSION_ID_RE.test(sessionId)) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    // Allow normal browsing; block obvious flood (per IP+session).
    const rate = checkRateLimit(`activity:${ip}:${sessionId}`, 300, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        {
          status: 429,
          headers: rate.retryAfterSec
            ? { "Retry-After": String(rate.retryAfterSec) }
            : undefined,
        },
      );
    }

    if (!action || !VALID_ACTIONS.includes(action as ActivityAction)) {
      return NextResponse.json(
        { error: "Invalid action" },
        { status: 400 }
      );
    }

    if (metadata !== undefined && metadata !== null) {
      const size = JSON.stringify(metadata).length;
      if (size > MAX_METADATA_BYTES) {
        return NextResponse.json(
          { error: "metadata too large" },
          { status: 400 }
        );
      }
    }

    const activityLog = await prisma.activityLog.create({
      data: {
        sessionId,
        action: action as ActivityAction,
        productId: productId || null,
        orderId: orderId || null,
        metadata: metadata || null,
      },
    });

    return NextResponse.json({ success: true, id: activityLog.id });
  } catch (error) {
    console.error("Error logging activity:", error);
    return NextResponse.json(
      { error: "Failed to log activity" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await requirePermission("reports.view");
  if (auth instanceof NextResponse) return auth;

  try {
    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get("action");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = Math.min(parseInt(searchParams.get("page") || "1"), 10_000);
    const limit = Math.min(parseInt(searchParams.get("limit") || "100"), 500);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (action && VALID_ACTIONS.includes(action as ActivityAction)) {
      where.action = action;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        (where.createdAt as Record<string, Date>).gte = new Date(startDate);
      }
      if (endDate) {
        (where.createdAt as Record<string, Date>).lte = new Date(endDate);
      }
    }

    const [logs, total, stats] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.activityLog.count({ where }),
      prisma.activityLog.groupBy({
        by: ["action"],
        where,
        _count: { action: true },
      }),
    ]);

    const funnelStats = VALID_ACTIONS.reduce(
      (acc, actionName) => {
        const stat = stats.find((s: { action: string; _count: { action: number } }) => s.action === actionName);
        acc[actionName] = stat?._count.action || 0;
        return acc;
      },
      {} as Record<string, number>
    );

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      funnelStats,
    });
  } catch (error) {
    console.error("Error fetching activity logs:", error);
    return NextResponse.json(
      { error: "Failed to fetch activity logs" },
      { status: 500 }
    );
  }
}