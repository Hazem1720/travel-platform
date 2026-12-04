import type { NextConfig } from "next";

// Where the NestJS API runs. Server-side only: the browser never calls it
// directly, it calls /api/* on this app, which is forwarded (see rewrites).
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  // Cache Components is off on purpose: we use the classic App Router model
  // (pages that read cookies are dynamic SSR, `export const revalidate = N`
  // gives ISR), which maps one-to-one onto the rendering table in the brief
  // (section 9) and is what most docs and tutorials describe.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Same-origin API (ACC-19): the backend's httpOnly cookies are set on this
  // app's origin, so the browser sends them with every page request and
  // Server Components can forward them. No CORS needed in any environment,
  // and SameSite=Lax keeps working when frontend and backend are deployed
  // on different domains.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
