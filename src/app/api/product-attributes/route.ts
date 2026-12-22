import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/api-auth';
import { getSession } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { publishedProductWhere } from '@/lib/product-queries';
import { fieldLabel, getTemplateForCategory } from '@/lib/attributeTemplates';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    const slug = searchParams.get('slug');
    const locale = searchParams.get('locale') || 'en';

    if (!productId && !slug) {
      return NextResponse.json({ error: 'productId or slug required' }, { status: 400 });
    }

    const session = await getSession();
    const canReadUnpublished = Boolean(
      session && hasPermission(session.role, 'products.view'),
    );

    const product = await prisma.product.findFirst({
      where: {
        ...(productId ? { id: productId } : { slug: slug! }),
        ...(canReadUnpublished ? {} : publishedProductWhere),
      },
      include: {
        category: true,
        attributeValues: true,
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const template = await getTemplateForCategory(product.category?.slug);
    if (!template) {
      return NextResponse.json({
        productId: product.id,
        attributes: [],
        fields: [],
      });
    }

    const valueMap = new Map(product.attributeValues.map((v) => [v.fieldKey, v.value]));

    const attributes = template.fields.map((field) => ({
      key: field.key,
      label: fieldLabel(field, locale),
      type: field.type,
      options:
        field.type === 'select' && field.options
          ? (JSON.parse(field.options) as string[])
          : null,
      value: valueMap.get(field.key) ?? '',
    }));

    return NextResponse.json({
      productId: product.id,
      templateId: template.id,
      attributes,
    });
  } catch (error) {
    console.error('product-attributes GET', error);
    return NextResponse.json({ error: 'Failed to load attributes' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requirePermission('products.edit');
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { productId, values } = body as {
      productId: string;
      values: { fieldKey: string; value: string }[];
    };

    if (!productId || !Array.isArray(values)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    for (const { fieldKey, value } of values) {
      await prisma.productAttributeValue.upsert({
        where: {
          productId_fieldKey: { productId, fieldKey },
        },
        create: { productId, fieldKey, value },
        update: { value },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('product-attributes PUT', error);
    return NextResponse.json({ error: 'Failed to save attributes' }, { status: 500 });
  }
}