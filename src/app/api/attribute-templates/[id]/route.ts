import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { name, categorySlug, fields } = body as {
      name?: string;
      categorySlug?: string | null;
      fields?: {
        id?: string;
        key: string;
        type?: string;
        options?: string | null;
        sortOrder?: number;
        labels?: Record<string, string>;
      }[];
    };

    await prisma.attributeTemplate.update({
      where: { id: params.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(categorySlug !== undefined ? { categorySlug: categorySlug || null } : {}),
      },
    });

    if (fields) {
      await prisma.attributeField.deleteMany({ where: { templateId: params.id } });
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        await prisma.attributeField.create({
          data: {
            templateId: params.id,
            key: f.key,
            type: f.type || 'text',
            options: f.options ?? null,
            sortOrder: f.sortOrder ?? i,
            translations: {
              create: Object.entries(f.labels || { en: f.key }).map(([locale, label]) => ({
                locale,
                label,
              })),
            },
          },
        });
      }
    }

    const template = await prisma.attributeTemplate.findUnique({
      where: { id: params.id },
      include: {
        fields: {
          orderBy: { sortOrder: 'asc' },
          include: { translations: true },
        },
      },
    });

    return NextResponse.json({ template });
  } catch (error) {
    console.error('attribute-templates PUT', error);
    return NextResponse.json({ error: 'Failed to update template' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.attributeTemplate.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('attribute-templates DELETE', error);
    return NextResponse.json({ error: 'Failed to delete template' }, { status: 500 });
  }
}