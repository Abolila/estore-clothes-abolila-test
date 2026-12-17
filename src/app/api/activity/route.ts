import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const VALID_ACTIONS = [
  "view_product",
  "add_to_cart",
  "start_checkout",
  "complete_order",
  "cancel_order",
] as const;

type ActivityAction = (typeof VALID_ACTIONS)[number];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, action, productId, orderId, metadata } = body;

    if (!sessionId || typeof sessionId !== "string") {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    if (!action || !VALID_ACTIONS.includes(action as ActivityAction)) {
      return NextResponse.json(
        { error: "Invalid action" },
        { status: 400 }
      );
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
  try {
    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get("action");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "100");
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
      (acc, action) => {
        const stat = stats.find((s: { action: string; _count: { action: number } }) => s.action === action);
        acc[action] = stat?._count.action || 0;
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
