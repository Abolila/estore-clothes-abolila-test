import { prisma } from '@/lib/prisma';

export async function getTemplateForCategory(categorySlug?: string | null) {
  if (!categorySlug) {
    return prisma.attributeTemplate.findFirst({
      where: { categorySlug: null },
      include: {
        fields: {
          orderBy: { sortOrder: 'asc' },
          include: { translations: true },
        },
      },
    });
  }
  const specific = await prisma.attributeTemplate.findFirst({
    where: { categorySlug },
    include: {
      fields: {
        orderBy: { sortOrder: 'asc' },
        include: { translations: true },
      },
    },
  });
  if (specific) return specific;

  return prisma.attributeTemplate.findFirst({
    where: { categorySlug: null },
    include: {
      fields: {
        orderBy: { sortOrder: 'asc' },
        include: { translations: true },
      },
    },
  });
}

export function fieldLabel(
  field: { key: string; translations: { locale: string; label: string }[] },
  locale: string
): string {
  return (
    field.translations.find((t) => t.locale === locale)?.label ||
    field.translations.find((t) => t.locale === 'en')?.label ||
    field.key
  );
}