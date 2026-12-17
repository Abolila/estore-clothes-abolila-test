import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface CartItemInput {
  variantId: string;
  quantity: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { items } = body as { items: CartItemInput[] };

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "No items provided" },
        { status: 400 }
      );
    }

    const variantIds = items.map((item) => item.variantId);
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        product: {
          include: {
            translations: true,
          },
        },
      },
    });

    const validationResults: Array<{
      variantId: string;
      valid: boolean;
      error?: string;
      availableStock?: number;
      requestedQuantity: number;
      product?: {
        id: string;
        name: string;
        price: number;
        image?: string;
      };
    }> = [];

    let allValid = true;

    for (const item of items) {
      const variant = variants.find((v: { id: string }) => v.id === item.variantId);

      if (!variant) {
        validationResults.push({
          variantId: item.variantId,
          valid: false,
          error: "PRODUCT_NOT_FOUND",
          requestedQuantity: item.quantity,
        });
        allValid = false;
        continue;
      }

      if (variant.product.status !== "ACTIVE") {
        validationResults.push({
          variantId: item.variantId,
          valid: false,
          error: "PRODUCT_UNAVAILABLE",
          requestedQuantity: item.quantity,
          product: {
            id: variant.product.id,
            name: variant.product.translations[0]?.name || "Unknown",
            price: Number(variant.product.price),
            image: variant.images[0],
          },
        });
        allValid = false;
        continue;
      }

      if (variant.stock < item.quantity) {
        validationResults.push({
          variantId: item.variantId,
          valid: variant.stock > 0,
          error: variant.stock === 0 ? "OUT_OF_STOCK" : "INSUFFICIENT_STOCK",
          availableStock: variant.stock,
          requestedQuantity: item.quantity,
          product: {
            id: variant.product.id,
            name: variant.product.translations[0]?.name || "Unknown",
            price: Number(variant.product.price),
            image: variant.images[0],
          },
        });
        if (variant.stock === 0) {
          allValid = false;
        }
        continue;
      }

      validationResults.push({
        variantId: item.variantId,
        valid: true,
        availableStock: variant.stock,
        requestedQuantity: item.quantity,
        product: {
          id: variant.product.id,
          name: variant.product.translations[0]?.name || "Unknown",
          price: Number(variant.product.price),
          image: variant.images[0],
        },
      });
    }

    return NextResponse.json({
      valid: allValid,
      results: validationResults,
    });
  } catch (error) {
    console.error("Error validating cart:", error);
    return NextResponse.json(
      { error: "Failed to validate cart" },
      { status: 500 }
    );
  }
}
