import { NextResponse } from "next/server";
import { getFreeShippingThreshold } from "@/lib/free-shipping";
import { getConfiguredWhatsAppNumber, normalizeWhatsAppNumber } from "@/lib/whatsapp";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const freeShippingMinOrder = await getFreeShippingThreshold();
  let whatsapp = getConfiguredWhatsAppNumber();
  try {
    const row = await prisma.storeSetting.findUnique({ where: { key: "whatsapp_number" } });
    if (row?.value) {
      whatsapp = normalizeWhatsAppNumber(row.value) ?? whatsapp;
    }
  } catch {
    /* keep config fallback */
  }
  return NextResponse.json({
    freeShippingMinOrder,
    paymentMethods: ["COD"],
    whatsapp,
    brand: {
      ar: "أبوليلى",
      en: "AboLila",
      he: "אבוליילי",
    },
  });
}