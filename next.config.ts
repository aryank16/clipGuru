import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The render job copies the video bundle (npm run bundle:video) into a Vercel Sandbox.
  outputFileTracingIncludes: {
    "/api/inngest": ["./.remotion-bundle/**/*"],
  },
  partialPrefetching: true,
  // The service worker must never be cached, so a fix to it reaches installed apps on the next visit.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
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
