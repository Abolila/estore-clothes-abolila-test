import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getDiscountPercent } from '@/lib/utils';
import { brand } from '@/config/store.config';
import { getSeoMessages, productMetadata } from '@/lib/seo';
import { fieldLabel, getTemplateForCategory } from '@/lib/attributeTemplates';
import ProductDetailClient from './ProductDetailClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

async function getProduct(slug: string, locale: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: 'asc' } },
      variants: true,
      attributeValues: true,
      category: {
        include: {
          translations: { where: { locale } },
        },
      },
    },
  });

  return product;
}

async function getRelatedProducts(categoryId: string | null, currentId: string, locale: string) {
  if (!categoryId) return [];
  const rows = await prisma.product.findMany({
    where: {
      categoryId,
      id: { not: currentId },
      status: 'ACTIVE',
    },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: 'asc' }, take: 2 },
      variants: true,
    },
    take: 4,
  });
  // Prisma Decimal cannot cross the server→client boundary: send plain numbers.
  return rows.map((p) => ({
    ...p,
    price: Number(p.price),
    comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getProduct(slug, locale);
  
  if (!product) {
    return { title: 'Product Not Found' };
  }

  const translation = product.translations[0];
  const name = translation?.name || product.slug;
  const description = translation?.description || '';
  const messages = await getSeoMessages(locale);

  return productMetadata(name, description, messages, product.images[0]?.url);
}

export default async function ProductDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  
  const product = await getProduct(slug, locale);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedProducts(product.categoryId, product.id, locale);

  const translation = product.translations[0];
  const categoryTranslation = product.category?.translations[0];
  const price = Number(product.price);
  const comparePrice = product.comparePrice != null ? Number(product.comparePrice) : null;
  const discount = comparePrice ? getDiscountPercent(price, comparePrice) : 0;

  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

  const template = product.category ? await getTemplateForCategory(product.category.slug) : null;
  const valueMap = new Map(product.attributeValues.map((v) => [v.fieldKey, v.value]));
  const specifications =
    template?.fields.map((field) => ({
      key: field.key,
      label: fieldLabel(field, locale),
      value: valueMap.get(field.key) ?? '',
    })) ?? [];

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: translation?.name || product.slug,
    description: translation?.description,
    image: product.images.map(img => img.url),
    sku: product.slug,
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: brand.currency,
      availability: totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-8 text-sm">
          <ol className="flex items-center gap-2 text-primary-500">
            <li>
              <Link href={`/${locale}`} className="hover:text-black">
                Home
              </Link>
            </li>
            <li>/</li>
            {product.category && (
              <>
                <li>
                  <Link
                    href={`/${locale}/category/${product.category.slug}`}
                    className="hover:text-black"
                  >
                    {categoryTranslation?.name || product.category.slug}
                  </Link>
                </li>
                <li>/</li>
              </>
            )}
            <li className="text-black">{translation?.name || product.slug}</li>
          </ol>
        </nav>

        <ProductDetailClient
          product={{
            id: product.id,
            slug: product.slug,
            price,
            comparePrice,
            name: translation?.name || product.slug,
            description: translation?.description || '',
            images: product.images,
            variants: product.variants,
            categorySlug: product.category?.slug ?? '',
            discount,
            totalStock,
            createdAt: product.createdAt.toISOString(),
          }}
          relatedProducts={relatedProducts}
          specifications={specifications}
          locale={locale}
        />
      </div>
    </>
  );
}
