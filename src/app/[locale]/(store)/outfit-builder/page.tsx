import { Metadata } from 'next';
import { storefrontMetadata } from '@/lib/seo';
import { isOutfitPreviewEnabled } from '@/lib/outfit-preview';
import OutfitBuilderClient from './OutfitBuilderClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string }>;
}

const metaByLocale: Record<string, { title: string; description: string }> = {
  en: {
    title: "We'll Style Your Look",
    description:
      'Mix blouse, trousers, jacket, shirt, shoes, belt, and boots by occasion, style, and color.',
  },
  ar: {
    title: 'بنسقلك لبستك',
    description:
      'ننسّق لك البلوزة والجاكيت والقميص والحذاء والحزام والبوت حسب المناسبة والستايل واللون.',
  },
  he: {
    title: 'נסגור לך את הלוק',
    description: 'שילוב בלוז, ז׳קט, חולצה, נעליים, חגורה ומגפיים לפי אירוע, סגנון וצבע.',
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const meta = metaByLocale[locale] || metaByLocale.en;
  return storefrontMetadata({
    locale,
    path: '/outfit-builder',
    title: `${meta.title} | AboLila`,
    description: meta.description,
  });
}

export default async function OutfitBuilderPage({ params }: Props) {
  const { locale } = await params;
  return (
    <div className="container mx-auto px-[13px] md:px-[21px] py-[34px]">
      <OutfitBuilderClient locale={locale} previewEnabled={isOutfitPreviewEnabled()} />
    </div>
  );
}