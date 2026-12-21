import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

// Phones on the same private network open the dev server through this computer's LAN address.
// Next.js otherwise blocks its dev assets and HMR connection, leaving server HTML with inert buttons.
const localAddresses = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter(({ address, family, internal }) => {
    if (internal || family !== "IPv4") return false;
    const [first = 0, second = 0] = address.split(".").map(Number);
    return (
      first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168)
    );
  })
  .map(({ address }) => address);

const nextConfig: NextConfig = {
  allowedDevOrigins: localAddresses,
  // Next.js 16 defaults from create-next-app: data is dynamic unless cached, and pages are
  // prerendered as a static shell (Partial Prerendering). See node_modules/next/dist/docs.
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    // The root layout sits under app/[lang], so unmatched addresses need their own 404 page.
    globalNotFound: true,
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
