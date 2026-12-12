import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 días
    deviceSizes: [390, 640, 828, 1080],
    imageSizes: [84, 128, 256, 384],
  },
};

export default nextConfig;
