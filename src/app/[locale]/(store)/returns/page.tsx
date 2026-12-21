import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getSeoMessages, storefrontMetadata } from '@/lib/seo';
import { ReturnRequestForm } from './ReturnRequestForm';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  setRequestLocale(locale);
  const m = await getSeoMessages(locale);
  return storefrontMetadata({
    locale,
    path: '/returns',
    title: m.seo.returnsTitle,
    description: m.seo.returnsDescription,
  });
}

export default async function ReturnsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as {
    returns: Record<string, string>;
  };
  const t = messages.returns;

  const sections = ['overview', 'eligibility', 'codProcess', 'exchanges', 'contact'] as const;

  return (
    <article className="container mx-auto px-4 py-phi-5 max-w-3xl animate-fade-in">
      <h1 className="font-display text-3xl md:text-4xl mb-phi-3">{t.title}</h1>
      <p className="text-primary-600 mb-phi-5 leading-relaxed">{t.intro}</p>
      <div className="space-y-phi-5">
        {sections.map((key) => (
          <section key={key}>
            <h2 className="font-semibold text-xl mb-phi-2">{t[`${key}Title`]}</h2>
            <p className="text-primary-600 leading-relaxed whitespace-pre-line">{t[`${key}Body`]}</p>
          </section>
        ))}
      </div>
      <div className="mt-phi-5">
        <ReturnRequestForm />
      </div>
    </article>
  );
}