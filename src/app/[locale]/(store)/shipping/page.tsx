import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ContentPage } from '@/components/store/ContentPage';
import { storefrontMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string }>;
}

type PageMessages = {
  shippingPage: Record<string, string>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as PageMessages;
  return storefrontMetadata({
    locale,
    path: '/shipping',
    title: messages.shippingPage.metaTitle,
    description: messages.shippingPage.metaDescription,
  });
}

export default async function ShippingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as PageMessages;
  const t = messages.shippingPage;
  const keys = ['zones', 'timing', 'cod', 'free'] as const;
  const sections = keys.map((key) => ({
    title: t[`${key}Title`],
    body: t[`${key}Body`],
  }));

  return <ContentPage title={t.title} intro={t.intro} sections={sections} />;
}