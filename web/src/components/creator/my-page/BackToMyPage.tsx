import Link from "next/link";

/** On the editors reached from "My page", the way back to it. */
export function BackToMyPage({ href }: { href: string }) {
  return (
    <Link className="sx-back" href={href}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 6l-6 6 6 6" />
      </svg>
      My page
    </Link>
  );
}
