import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CreatorStudio } from "@/components/studio/CreatorStudio";
import { devToolsOn } from "@/config/env";
import "@/styles/studio.css";

export const metadata: Metadata = {
  title: "Creator Studio (design preview)",
  robots: { index: false, follow: false },
};

/**
 * Developer-only design preview of the creator's own page: edit on one side, the public profile live on the
 * other. Nothing is saved. Returns 404 in production.
 */
export default function CreatorStudioPage() {
  if (!devToolsOn) notFound();
  return (
    <Suspense fallback={null}>
      <Studio />
    </Suspense>
  );
}

/** Read the clock at request time (not at build time), then hand the year to the studio. */
async function Studio() {
  await connection();
  return <CreatorStudio year={new Date().getFullYear()} />;
}
