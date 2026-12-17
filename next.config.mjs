/**
 * @fileoverview Next.js configuration
 * 
 * Configuration for:
 * - next-intl internationalization
 * - Image optimization
 * - Webpack customizations
 * 
 * @see https://nextjs.org/docs/app/building-your-application/configuring
 */

import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
};

export default withNextIntl(nextConfig);
