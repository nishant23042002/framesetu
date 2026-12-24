import type { Metadata } from "next";
import { DevToolsMount } from "@/components/dev/DevToolsMount";
import "@/styles/portal.css";
import "@/styles/studio.css";

/**
 * The working areas: the team's console (/admin, with its own unlinked sign-in page) and the creator area
 * (/creator, reached through the website's one sign-in). They have their own frame, and none of the public
 * website around them. Nothing here is for search engines, and nothing is kept in a shared cache.
 */
export const metadata: Metadata = {
  title: { default: "FRAMESETU", template: "%s | FRAMESETU" },
  robots: { index: false, follow: false, nocache: true },
};

export default function PortalLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <>
      {children}
      <DevToolsMount />
    </>
  );
}
