import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ContentPage } from '@/components/store/ContentPage';
import { storefrontMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string }>;
}

type PageMessages = {
  contactPage: Record<string, string>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as PageMessages;
  return storefrontMetadata({
    locale,
    path: '/contact',
    title: messages.contactPage.metaTitle,
    description: messages.contactPage.metaDescription,
  });
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as PageMessages;
  const t = messages.contactPage;
  const keys = ['whatsapp', 'hours', 'cod'] as const;
  const sections = keys.map((key) => ({
    title: t[`${key}Title`],
    body: t[`${key}Body`],
  }));

  return <ContentPage title={t.title} intro={t.intro} sections={sections} />;
}