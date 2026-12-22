import { NextResponse } from "next/server";
import { outfitPreviewStatus } from "@/lib/outfit-preview";

export const dynamic = "force-dynamic";

/** Reports instant preview availability. Does not load models or generate a person clip. */
export async function GET() {
  return NextResponse.json(outfitPreviewStatus());
}
