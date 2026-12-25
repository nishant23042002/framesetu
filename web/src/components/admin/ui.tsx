import Link from "next/link";
import type { ReactNode } from "react";
import type { Tone } from "@/lib/admin/labels";

/** Small server components every console page is built from. Styles: styles/admin.css. */
export function PageHead({ eyebrow = "Admin", title, children, actions }: { eyebrow?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="pt-head">
      <div>
        <p className="type-eyebrow">{eyebrow}</p>
        <h1 className="type-h2">{title}</h1>
        {children ? <p className="pt-lead">{children}</p> : null}
      </div>
      {actions ? <div className="pt-actions">{actions}</div> : null}
    </header>
  );
}

export function Chip({ tone = "off", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className="pt-chip" data-tone={tone}>
      {children}
    </span>
  );
}

export function StatusChip({ map, status }: { map: Record<string, { label: string; tone: Tone }>; status: string }) {
  const s = map[status] ?? { label: status, tone: "off" as const };
  return <Chip tone={s.tone}>{s.label}</Chip>;
}

export function Card({ title, lead, children, id }: { title?: string; lead?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="pt-card" id={id}>
      {title ? <h2>{title}</h2> : null}
      {lead ? <p className="pt-muted">{lead}</p> : null}
      {children}
    </section>
  );
}

export function Tabs({ tabs, current, label }: { tabs: { id: string; label: string; href: string; n?: number }[]; current: string; label: string }) {
  return (
    <nav className="pt-tabs" aria-label={label}>
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} aria-current={t.id === current ? "page" : undefined}>
          {t.label}
          {t.n !== undefined ? <em>{t.n}</em> : null}
        </Link>
      ))}
    </nav>
  );
}

/** A plain GET form, so a search is a link that can be shared and works without script. */
export function SearchForm({ q, placeholder, hidden, children }: { q: string; placeholder: string; hidden?: Record<string, string>; children?: ReactNode }) {
  return (
    <form className="pt-search" role="search">
      {Object.entries(hidden ?? {}).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}
      <input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} />
      {children}
      <button type="submit" className="pt-btn pt-btn-quiet">
        Search
      </button>
    </form>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="pt-empty">{children}</p>;
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="pt-pager" aria-label="Pages of results">
      {page > 1 ? <Link href={href(page - 1)}>Newer</Link> : <span />}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages ? <Link href={href(page + 1)}>Older</Link> : <span />}
    </nav>
  );
}
