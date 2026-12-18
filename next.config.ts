import type { NextConfig } from "next";

/**
 * STATIC_DEMO=1 builds a static copy of the site for GitHub Pages (see `npm run build:demo`).
 * It has no server: forms are accepted but nothing is saved, and data is fixed at build time.
 */
const demo = process.env.STATIC_DEMO === "1";
const basePath = process.env.BASE_PATH || undefined;

const nextConfig: NextConfig = {
  // libSQL ships native bindings for local SQLite files; keep it out of the bundle.
  serverExternalPackages: ["@libsql/client", "libsql"],
  env: { NEXT_PUBLIC_DEMO: demo ? "1" : "" },
  // Provider documents are uploaded through a server action (max 5 MB, see src/lib/files.ts).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  ...(demo && {
    output: "export",
    basePath,
    trailingSlash: true,
    // Only .tsx files count as routes, so src/proxy.ts (not supported in a static export) is skipped.
    pageExtensions: ["tsx"],
  }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
    ...(demo && { resolveAlias: {
        "@/app/actions": "./src/lib/demo-actions.ts",
        "@/app/portal-actions": "./src/lib/demo-portal-actions.ts",
      } }),
  },
};

export default nextConfig;
