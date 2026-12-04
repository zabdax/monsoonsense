import type { NextConfig } from "next";

// Static export: the whole dashboard (including the simulation engine) runs
// client-side, so it works offline from a local static server and on Vercel.
const nextConfig: NextConfig = {
  output: "export",
  // Emit observatory/index.html etc. so any static server (even python -m http.server) works offline.
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@monsoonsense/engine"],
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
