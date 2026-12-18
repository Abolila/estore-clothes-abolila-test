import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const idsParam = searchParams.get("ids");
    const locale = searchParams.get("locale") || "ar";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "12");
    const skip = (page - 1) * limit;
    const ids = idsParam
      ? idsParam.split(",").map((id) => id.trim()).filter(Boolean)
      : [];

    const where: Record<string, unknown> = {
      status: "ACTIVE",
    };

    if (ids.length > 0) {
      where.id = { in: ids };
    }

    if (category) {
      where.category = {
        slug: category,
      };
    }

    if (search) {
      where.translations = {
        some: {
          locale,
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        },
      };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          translations: {
            where: { locale },
          },
          images: { orderBy: { position: "asc" }, take: 2 },
          variants: true,
          category: {
            include: {
              translations: {
                where: { locale },
              },
            },
          },
        },
        skip: ids.length > 0 ? 0 : skip,
        take: ids.length > 0 ? ids.length : limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission("products.create");
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { slug, price, comparePrice, categoryId, translations, variants } = body;

    const product = await prisma.product.create({
      data: {
        slug,
        price,
        comparePrice,
        categoryId,
        translations: {
          create: translations,
        },
        variants: {
          create: variants,
        },
      },
      include: {
        translations: true,
        variants: true,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
