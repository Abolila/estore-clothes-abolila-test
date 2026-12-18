import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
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
