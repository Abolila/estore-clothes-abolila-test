import { Metadata } from 'next';
import { unstable_setRequestLocale } from 'next-intl/server';

export const dynamic = 'force-dynamic';
import CheckoutClient from './CheckoutClient';

interface Props {
  params: { locale: string };
}

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  unstable_setRequestLocale(locale);
  const messages = (await import(`../../../../messages/${locale}.json`)).default as {
    checkout: { metaTitle: string; metaDescription: string };
  };
  return {
    title: messages.checkout.metaTitle,
    description: messages.checkout.metaDescription,
  };
}

export default async function CheckoutPage({ params: { locale } }: Props) {
  unstable_setRequestLocale(locale);
  const messages = (await import(`../../../../messages/${locale}.json`)).default as {
    checkout: Record<string, string>;
  };

  return (
    <div className="container mx-auto px-4 py-phi-5 max-w-lg animate-fade-in">
      <h1 className="font-display text-3xl mb-phi-3">{messages.checkout.title}</h1>
      <p className="text-primary-600 mb-phi-5">{messages.checkout.codOnly}</p>
      <CheckoutClient locale={locale} />
    </div>
  );
}