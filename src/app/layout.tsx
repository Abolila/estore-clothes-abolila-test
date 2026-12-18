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
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap"
        rel="stylesheet"
      />
      {children}
    </>
  );
}
