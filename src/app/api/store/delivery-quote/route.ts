import { NextRequest, NextResponse } from "next/server";
import { quoteDeliveryFee } from "@/lib/delivery-pricing";
import { ensureDefaultDeliveryZones } from "@/lib/ensure-delivery-zones";

export async function POST(request: NextRequest) {
  try {
    await ensureDefaultDeliveryZones();
    const body = await request.json();
    const quote = await quoteDeliveryFee({
      zoneId: body.zoneId,
      zoneSlug: body.zoneSlug,
      cityId: body.cityId,
      cityName: body.cityName,
      area: body.area,
      addressLine: body.addressLine,
    });
    return NextResponse.json(quote);
  } catch (error) {
    console.error("Delivery quote error:", error);
    return NextResponse.json({ error: "Failed to quote delivery" }, { status: 500 });
  }
}