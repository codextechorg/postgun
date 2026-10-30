import type { NextConfig } from "next";

// The whole app is a per-user, real-time dashboard, so every route renders
// dynamically. Cache Components is left off on purpose.
const nextConfig: NextConfig = {
  serverExternalPackages: ["mysql2", "exceljs"],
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
