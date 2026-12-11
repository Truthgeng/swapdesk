import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads live shop data, so pages render per request.
  cacheComponents: false,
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
