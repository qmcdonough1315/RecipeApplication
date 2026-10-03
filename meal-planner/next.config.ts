import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
    // Three cookbook pages can exceed the 10MB default and arrive cut off.
    proxyClientMaxBodySize: "32mb",
  },
};

export default nextConfig;
