import { NextResponse } from "next/server";
import { getFreeShippingThreshold } from "@/lib/free-shipping";

export async function GET() {
  const freeShippingMinOrder = await getFreeShippingThreshold();
  return NextResponse.json({
    freeShippingMinOrder,
    paymentMethods: ["COD"],
    brand: {
      ar: "أبوليلى",
      en: "AboLila",
      he: "אבוליילי",
    },
  });
}