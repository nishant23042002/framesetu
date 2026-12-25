/**
 * Creators add videos as links (YouTube, Vimeo or Instagram); FrameSetu does not host video files. A pasted
 * link is read into who it is from and which video it is, and every address the website uses is built again from
 * those two, so nothing else in what was pasted is ever used.
 */
export type VideoProvider = "youtube" | "vimeo" | "instagram";
export type VideoLink = { provider: VideoProvider; id: string; url: string };

export const PROVIDER_NAME: Record<VideoProvider, string> = { youtube: "YouTube", vimeo: "Vimeo", instagram: "Instagram" };

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{6,12}$/;
const INSTAGRAM_ID = /^[A-Za-z0-9_-]{5,40}$/;

export function canonicalVideoUrl(provider: VideoProvider, id: string): string {
  if (provider === "youtube") return `https://www.youtube.com/watch?v=${id}`;
  if (provider === "vimeo") return `https://vimeo.com/${id}`;
  return `https://www.instagram.com/reel/${id}/`;
}

/** The player that opens when a visitor presses play. Instagram has no plain player, so it opens on Instagram. */
export function embedUrl(provider: VideoProvider, id: string): string | null {
  if (provider === "youtube") return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  if (provider === "vimeo") return `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`;
  return null;
}

export function parseVideoLink(raw: string): VideoLink | null {
  const text = raw.trim();
  if (!text || text.length > 500) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);
  const make = (provider: VideoProvider, id: string | null | undefined, shape: RegExp): VideoLink | null =>
    id && shape.test(id) ? { provider, id, url: canonicalVideoUrl(provider, id) } : null;

  if (host === "youtu.be") return make("youtube", parts[0], YOUTUBE_ID);
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[0] === "watch") return make("youtube", u.searchParams.get("v"), YOUTUBE_ID);
    if (["shorts", "embed", "live"].includes(parts[0] ?? "")) return make("youtube", parts[1], YOUTUBE_ID);
    return null;
  }
  if (host === "vimeo.com") return make("vimeo", parts[0], VIMEO_ID);
  if (host === "player.vimeo.com") return make("vimeo", parts[0] === "video" ? parts[1] : null, VIMEO_ID);
  if (host === "instagram.com") return ["reel", "p", "tv"].includes(parts[0] ?? "") ? make("instagram", parts[1], INSTAGRAM_ID) : null;
  return null;
}
