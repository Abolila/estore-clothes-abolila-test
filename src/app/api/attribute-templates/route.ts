import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission, requireSession } from '@/lib/api-auth';

export async function GET() {
  const auth = await requireSession();
  if (auth instanceof NextResponse) return auth;

  try {
    const templates = await prisma.attributeTemplate.findMany({
      include: {
        fields: {
          orderBy: { sortOrder: 'asc' },
          include: { translations: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ templates });
  } catch (error) {
    console.error('attribute-templates GET', error);
    return NextResponse.json({ error: 'Failed to load templates' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission('settings.edit');
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { slug, name, categorySlug, fields } = body as {
      slug: string;
      name: string;
      categorySlug?: string | null;
      fields?: {
        key: string;
        type?: string;
        options?: string | null;
        sortOrder?: number;
        labels?: Record<string, string>;
      }[];
    };

    if (!slug?.trim() || !name?.trim()) {
      return NextResponse.json({ error: 'slug and name required' }, { status: 400 });
    }

    const template = await prisma.attributeTemplate.create({
      data: {
        slug: slug.trim(),
        name: name.trim(),
        categorySlug: categorySlug?.trim() || null,
        fields: fields?.length
          ? {
              create: fields.map((f, i) => ({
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
              })),
            }
          : undefined,
      },
      include: {
        fields: { include: { translations: true }, orderBy: { sortOrder: 'asc' } },
      },
    });

    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    console.error('attribute-templates POST', error);
    return NextResponse.json({ error: 'Failed to create template' }, { status: 500 });
  }
}