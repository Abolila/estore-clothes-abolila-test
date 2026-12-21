import type { Metadata } from "next";
import { getSeoMessages, storefrontMetadata } from "@/lib/seo";

interface Props {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const messages = await getSeoMessages(locale);
  return storefrontMetadata({
    locale,
    path: "/order-tracking",
    title: messages.seo.trackingTitle,
    description: messages.seo.trackingDescription,
  });
}

export default function OrderTrackingLayout({ children }: Props) {
  return children;
}
