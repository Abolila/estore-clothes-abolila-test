import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ContentPage } from '@/components/store/ContentPage';
import { storefrontMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string }>;
}

type PageMessages = {
  termsPage: Record<string, string>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as PageMessages;
  return storefrontMetadata({
    locale,
    path: '/terms',
    title: messages.termsPage.metaTitle,
    description: messages.termsPage.metaDescription,
  });
}

export default async function TermsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as PageMessages;
  const t = messages.termsPage;
  const keys = ['orders', 'cod', 'pricing', 'law'] as const;
  const sections = keys.map((key) => ({
    title: t[`${key}Title`],
    body: t[`${key}Body`],
  }));

  return <ContentPage title={t.title} intro={t.intro} sections={sections} />;
}