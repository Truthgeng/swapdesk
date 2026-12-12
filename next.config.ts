import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads live shop data, so pages render per request.
  cacheComponents: false,
  devIndicators: false,
  // The WhatsApp preview image reads these fonts from disk at runtime.
  outputFileTracingIncludes: {
    "/q/[id]/opengraph-image": ["./assets/fonts/**"],
    "/s/[slug]/[stockId]/card": ["./assets/fonts/**"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
