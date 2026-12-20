import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "أبوليلى | AboLila",
  description:
    "متجر أبوليلى للملابس والأحذية — AboLila clothing and footwear — אבוליילי",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Fonts belong in [locale]/layout <head> (document that owns <html>).
  return <>{children}</>;
}
