import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/lib/i18n.ts");

const nextConfig: NextConfig = {
  serverExternalPackages: ["onnxruntime-node", "sharp"],
  // Safety net: old/bookmark links like /en/men → /en/category/men
  async redirects() {
    const locales = ["ar", "en", "he"];
    const cats = ["men", "women", "kids", "shoes", "accessories"];
    return locales.flatMap((locale) =>
      cats.map((slug) => ({
        source: `/${locale}/${slug}`,
        destination: `/${locale}/category/${slug}`,
        permanent: false,
      })),
    );
  },
  images: {
    // Demo/placeholder art is SVG; sandboxed + script-blocked per Next.js guidance.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // Next.js 16 + Tailwind v4: without this loader, `@import "tailwindcss"`
  // is never expanded and the storefront ships as unstyled HTML.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
};

export default withNextIntl(nextConfig);
