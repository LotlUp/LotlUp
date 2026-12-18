import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false, // don't let the dev server rewrite AGENTS.md / CLAUDE.md
  cacheComponents: true,
  partialPrefetching: true,
  // Signed-in screens load their data in the browser, so only check instant navigation where a page asks for it (dev only).
  experimental: { instantInsights: { validationLevel: "manual-warning" } },
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ],
  }],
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
