/** Storefront destinations for homepage sales and campaigns. */

export function saleHref(locale: string, slug: string): string {
  if (slug === "shoes-flash") return `/${locale}/category/shoes?onSale=true`;
  return `/${locale}/products?onSale=true&sale=${encodeURIComponent(slug)}`;
}

export function campaignHref(locale: string, slug: string): string {
  return `/${locale}/products?campaign=${encodeURIComponent(slug)}`;
}
