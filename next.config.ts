import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Result images are served from Clothsy's CDN; keep the optimiser away from
  // them so the embedded AI provenance metadata is preserved byte-for-byte.
  images: {
    unoptimized: true,
  },
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
