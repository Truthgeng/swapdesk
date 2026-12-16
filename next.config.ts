import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads live shop data, so pages render per request.
  cacheComponents: false,
  devIndicators: false,
  // The sample shop's old link keeps working after its rename.
  async redirects() {
    return [
      { source: "/s/nnebisi-gadget-hub", destination: "/s/two-truths-shop", permanent: true },
      { source: "/s/nnebisi-gadget-hub/:path*", destination: "/s/two-truths-shop/:path*", permanent: true },
    ];
  },
  // The WhatsApp preview image reads these fonts from disk at runtime.
  outputFileTracingIncludes: {
    "/q/[id]/opengraph-image": ["./assets/fonts/**", "./public/shops/**"],
    "/s/[slug]/[stockId]/card": ["./assets/fonts/**", "./public/shops/**"],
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
