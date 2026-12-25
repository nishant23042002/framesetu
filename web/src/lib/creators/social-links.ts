/**
 * The creator's own links as the public page shows them. What was typed is used only when it really points at
 * that site, so a page can never carry a link to somewhere else (or a script) under a familiar name.
 */
export type SocialLink = { label: string; href: string };

function onSite(value: string, hosts: string[]): string | null {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
    if (!hosts.includes(host) || url.username || url.password || url.port || url.pathname === "/") return null;
    url.protocol = "https:";
    return url.toString();
  } catch {
    return null;
  }
}

export function pageLinks(d: { instagram?: string; youtube?: string; facebook?: string }): SocialLink[] {
  const links: SocialLink[] = [];
  const insta = (d.instagram ?? "").trim().replace(/^@/, "");
  const handle = /^[A-Za-z0-9._]{1,30}$/.test(insta) && !insta.includes("instagram.com") ? insta : null;
  const instaUrl = handle ? `https://instagram.com/${handle}` : insta ? onSite(insta, ["instagram.com"]) : null;
  if (instaUrl) links.push({ label: handle ? `Instagram @${handle}` : "Instagram", href: instaUrl });
  const youtube = d.youtube?.trim() ? onSite(d.youtube.trim(), ["youtube.com", "youtu.be"]) : null;
  if (youtube) links.push({ label: "YouTube", href: youtube });
  const facebook = d.facebook?.trim() ? onSite(d.facebook.trim(), ["facebook.com", "fb.com"]) : null;
  if (facebook) links.push({ label: "Facebook", href: facebook });
  return links;
}
