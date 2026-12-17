// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  GENDERS,
  productToOutfitItem,
  suggestOutfits,
  type OutfitGender,
} from '@/lib/outfit';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const locale = (body.locale as string) || 'en';
    const gender = body.gender as OutfitGender;
    const occasions = (body.occasions as string[]) || [];
    const styles = (body.styles as string[]) || [];
    const preferredColors = (body.preferredColors as string[]) || [];
    const limit = Math.min(Number(body.limit) || 6, 12);

    if (!gender || !GENDERS.includes(gender)) {
      return NextResponse.json({ error: 'Valid gender required' }, { status: 400 });
    }

    const products = await prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        outfitSlot: { not: null },
        gender: { in: [gender, 'unisex'] },
        variants: { some: { stock: { gt: 0 } } },
      },
      include: {
        translations: { where: { locale } },
        images: { orderBy: { position: 'asc' }, take: 1 },
        variants: true,
      },
    });

    const catalog = products
      .map(productToOutfitItem)
      .filter((p): p is NonNullable<typeof p> => p !== null);

    const outfits = suggestOutfits(catalog, {
      gender,
      occasions,
      styles,
      preferredColors,
      limit,
    });

    return NextResponse.json({ outfits, catalogSize: catalog.length });
  } catch (error) {
    console.error('outfit suggest', error);
    return NextResponse.json({ error: 'Failed to build outfits' }, { status: 500 });
  }
}