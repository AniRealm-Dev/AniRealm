import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.myanimelist.net' },
      { protocol: 'https', hostname: 'img.jikan.moe' },
      { protocol: 'https', hostname: 'placehold.co' },
      // Jikan CDN occasionally serves from both
    ],
  },
};

export default nextConfig;
