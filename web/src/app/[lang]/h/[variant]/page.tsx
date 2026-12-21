import type { Metadata } from "next";
import { Suspense } from "react";
import { HomePage } from "@/components/home/HomePage";
import { HOME_VARIANTS } from "@/config/home";

/**
 * The home page, prebuilt once per variant. The proxy (src/proxy.ts) sends every visit to "/" to one of
 * these at random, so the first style card on the deck differs from visit to visit while each page is
 * still static HTML. The variant only decides the first cards of the deck (src/lib/deck/queue.ts);
 * everything else is identical. Nobody is meant to open /h/<n> directly: the proxy redirects it to "/",
 * robots.txt disallows it, and the canonical address is "/".
 */
export function generateStaticParams() {
  return Array.from({ length: HOME_VARIANTS }, (_, i) => ({ variant: String(i) }));
}

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

async function VariantContent({ params }: Pick<PageProps<"/[lang]/h/[variant]">, "params">) {
  const { variant } = await params;
  const n = Number.parseInt(variant, 10);
  return <HomePage variant={Number.isFinite(n) && n >= 0 ? n : 0} />;
}

export default function HomeVariantPage({ params }: PageProps<"/[lang]/h/[variant]">) {
  return (
    <Suspense fallback={null}>
      <VariantContent params={params} />
    </Suspense>
  );
}
