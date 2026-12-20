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
    path: "/checkout",
    title: messages.seo.checkoutTitle,
    description: messages.seo.checkoutDescription,
    index: false,
  });
}

export default function CheckoutLayout({ children }: Props) {
  return children;
}
