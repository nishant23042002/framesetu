import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";

/**
 * Fallback only: visits to "/" are sent to a prebuilt variant by the proxy (see h/[variant]/page.tsx).
 * This page renders the first variant, so "/" is a real page even where the proxy did not run.
 */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomeFallbackPage() {
  return <HomePage variant={0} />;
}
