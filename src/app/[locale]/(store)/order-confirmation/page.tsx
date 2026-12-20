import { Suspense } from "react";
import type { Metadata } from "next";
import { getSeoMessages, storefrontMetadata } from "@/lib/seo";
import OrderConfirmationClient from "./OrderConfirmationClient";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const messages = await getSeoMessages(locale);
  return storefrontMetadata({
    locale,
    path: "/order-confirmation",
    title: messages.seo.confirmationTitle,
    description: messages.seo.confirmationDescription,
    index: false,
  });
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          Loading…
        </div>
      }
    >
      <OrderConfirmationClient />
    </Suspense>
  );
}