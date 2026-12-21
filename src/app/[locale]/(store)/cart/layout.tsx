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
    path: "/cart",
    title: messages.seo.cartTitle,
    description: messages.seo.cartDescription,
    index: false,
  });
}

export default function CartLayout({ children }: Props) {
  return children;
}
