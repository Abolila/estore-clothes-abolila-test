import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ABOLILA STORE",
  description: "متجر أبوليلى للملابس والأحذية - Palestinian clothing and footwear store",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
