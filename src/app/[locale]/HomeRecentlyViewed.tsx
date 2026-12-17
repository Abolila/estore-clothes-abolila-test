'use client';

import { RecentlyViewed } from '@/components/ai/ProductRecommendations';

export default function HomeRecentlyViewed({ locale }: { locale: string }) {
  return <RecentlyViewed locale={locale} maxItems={8} />;
}