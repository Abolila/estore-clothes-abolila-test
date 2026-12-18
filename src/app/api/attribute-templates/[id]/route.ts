// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/api-auth';

type Ctx = { params: Promise<{ id: string }> }

export async function PUT(request: NextRequest, context: Ctx) {
  const auth = await requirePermission('products.edit');
  if (auth instanceof NextResponse) return auth;

  const params = await context.params;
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
      where: { id: (await context.params).id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(categorySlug !== undefined ? { categorySlug: categorySlug || null } : {}),
      },
    });

    if (fields) {
      await prisma.attributeField.deleteMany({ where: { templateId: (await context.params).id } });
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        await prisma.attributeField.create({
          data: {
            templateId: (await context.params).id,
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
      where: { id: (await context.params).id },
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

export async function DELETE(_request: NextRequest, context: Ctx) {
  const auth = await requirePermission('products.edit');
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await context.params;
    await prisma.attributeTemplate.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('attribute-templates DELETE', error);
    return NextResponse.json({ error: 'Failed to delete template' }, { status: 500 });
  }
}