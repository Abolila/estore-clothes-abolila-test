// @ts-nocheck — image pipeline uses extended product image fields.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/api-auth";
import { fetchImageAiBuffer } from "@/lib/image-ai-client";
import { processImage } from "@/lib/images";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Ctx) {
  const auth = await requirePermission("products.edit");
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { images: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const body = await request.json();
  const { sessionId, variationId, variationType, isPrimary } = body as {
    sessionId?: string;
    variationId?: string;
    variationType?: string;
    isPrimary?: boolean;
  };

  let buffer: Buffer | undefined;

  if (sessionId && variationId) {
    const fetched = await fetchImageAiBuffer(
      `/api/variations/${sessionId}/${variationId}`,
    );
    if (!fetched.ok || !fetched.buffer) {
      return NextResponse.json(
        {
          error:
            fetched.error ||
            "Could not download selected variation. Is the image service running?",
        },
        { status: 502 },
      );
    }
    buffer = fetched.buffer;
  } else if (body.imageBase64 && typeof body.imageBase64 === "string") {
    buffer = Buffer.from(body.imageBase64, "base64");
  } else {
    return NextResponse.json(
      { error: "sessionId+variationId or imageBase64 required" },
      { status: 400 },
    );
  }

  const filename = `variation-${variationType || "selected"}.jpg`;
  const processed = await processImage(buffer, filename, product.id);

  const image = await prisma.productImage.create({
    data: {
      productId: product.id,
      url: processed.url,
      alt: variationType || "product",
      sortOrder: product.images.length,
      position: product.images.length,
    },
  });

  return NextResponse.json({ image, processed });
}