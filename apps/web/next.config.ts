import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Transpile workspace packages
  transpilePackages: ['@pachamama/art-engine'],

  // Configure images
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'aggregator.walrus.site',
      },
    ],
  },
};

export default nextConfig;
