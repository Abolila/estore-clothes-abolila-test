import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  embedImageBuffer,
  visualSearchModelPresent,
} from "@/lib/visual-search/clip";
import {
  ensureCatalogEmbeddings,
  searchSimilarProducts,
  visualEmbeddingCount,
} from "@/lib/visual-search/index-catalog";
import { validateVisualSearchImage } from "@/lib/visual-search/validate-image";
import { VISUAL_SEARCH_MODEL_ID } from "@/lib/visual-search/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function GET() {
  const modelPresent = visualSearchModelPresent();
  let embeddingCount = 0;
  try {
    embeddingCount = await visualEmbeddingCount();
  } catch {
    embeddingCount = 0;
  }
  return NextResponse.json({
    ready: modelPresent && embeddingCount > 0,
    modelPresent,
    embeddingCount,
    modelId: VISUAL_SEARCH_MODEL_ID,
    offline: true,
  });
}

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`visual-search:${clientIp(request)}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many photo searches. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec ?? 60) },
      },
    );
  }

  if (!visualSearchModelPresent()) {
    return NextResponse.json(
      {
        error: "Visual search model is not installed",
        ready: false,
      },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart image upload" }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: "Image file required" }, { status: 400 });
  }

  const localeRaw = String(form.get("locale") || "ar");
  const locale = ["ar", "en", "he"].includes(localeRaw) ? localeRaw : "ar";
  const buffer = Buffer.from(await file.arrayBuffer());
  const valid = validateVisualSearchImage(buffer, file.type);
  if (!valid.ok) {
    return NextResponse.json({ error: valid.error }, { status: 400 });
  }

  try {
    await ensureCatalogEmbeddings();
    const query = await embedImageBuffer(buffer);
    const { products, scores } = await searchSimilarProducts({
      query,
      locale,
    });
    return NextResponse.json({
      products,
      scores,
      total: products.length,
      modelId: VISUAL_SEARCH_MODEL_ID,
    });
  } catch (error) {
    console.error("visual search failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Photo search failed" }, { status: 500 });
  }
}
