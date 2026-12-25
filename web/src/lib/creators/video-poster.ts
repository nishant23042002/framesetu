import "server-only";
import sharp from "sharp";
import type { VideoLink } from "./video-link";

/**
 * A still picture for a video, fetched once by our server when the link is added and stored with our own pictures,
 * so a visitor's phone talks to YouTube or Vimeo only when they press play. Only the two known picture hosts are
 * ever called. No picture (no internet, or Instagram) is fine: the page draws a plain card instead.
 */
const PICTURE_HOSTS = new Set(["i.ytimg.com", "i.vimeocdn.com"]);

async function get(url: string): Promise<Response | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), redirect: "error" });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

async function pictureUrl(video: VideoLink): Promise<string | null> {
  if (video.provider === "youtube") return `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
  if (video.provider !== "vimeo") return null;
  const res = await get(`https://vimeo.com/api/oembed.json?width=960&url=${encodeURIComponent(video.url)}`);
  const found = res ? ((await res.json().catch(() => null)) as { thumbnail_url?: unknown } | null) : null;
  return typeof found?.thumbnail_url === "string" ? found.thumbnail_url : null;
}

export async function videoPoster(video: VideoLink): Promise<{ thumb: Buffer; medium: Buffer } | null> {
  const url = await pictureUrl(video);
  if (!url || !PICTURE_HOSTS.has(new URL(url).hostname)) return null;
  const res = await get(url);
  if (!res) return null;
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > 3_000_000) return null;
  try {
    // 16:9, which also trims the black bars YouTube puts on its 4:3 still.
    const frame = (width: number) => sharp(bytes, { limitInputPixels: 20_000_000 }).resize(width, Math.round((width * 9) / 16), { fit: "cover" }).webp({ quality: 80 }).toBuffer();
    return { thumb: await frame(480), medium: await frame(960) };
  } catch {
    return null;
  }
}
