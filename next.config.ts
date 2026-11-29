import type { NextConfig } from "next";

// Cache Components is off on purpose: every page is private and per-request.
const nextConfig: NextConfig = {
  experimental: {
    // One 4 MB file per upload (MAX_FILE_BYTES) plus form overhead; the default is 1 MB.
    serverActions: { bodySizeLimit: "5mb" },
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
