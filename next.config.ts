import type { NextConfig } from "next";

// Cache Components is off on purpose: every page is private and per-request.
const nextConfig: NextConfig = {
  experimental: {
    // One 8 MB file per upload (MAX_FILE_BYTES) plus form overhead. Kept below the
    // 10 MB the proxy buffers by default, so no second limit needs raising.
    serverActions: { bodySizeLimit: "9mb" },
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
