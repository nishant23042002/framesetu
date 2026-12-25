"use client";

import { useState } from "react";
import { embedUrl, PROVIDER_NAME, type VideoProvider } from "@/lib/creators/video-link";

export type VideoCard = { id: string; provider: VideoProvider; videoId: string; url: string; title: string; poster: string | null };

/**
 * Video links as cards. Nothing from YouTube or Vimeo is loaded until the visitor presses play; an Instagram
 * video opens on Instagram.
 */
export function Videos({ videos }: { videos: VideoCard[] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  return (
    <ul className="pg-videos">
      {videos.map((v) => {
        const player = embedUrl(v.provider, v.videoId);
        const face = (
          <>
            {v.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.poster} alt="" loading="lazy" />
            ) : (
              <span className="pg-video-blank" />
            )}
            <span className="pg-video-play" aria-hidden="true" />
          </>
        );
        return (
          <li key={v.id}>
            <div className="pg-video-frame">
              {playing === v.id && player ? (
                <iframe src={player} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              ) : player ? (
                <button type="button" aria-label={`Play ${v.title} (loads from ${PROVIDER_NAME[v.provider]})`} onClick={() => setPlaying(v.id)}>
                  {face}
                </button>
              ) : (
                <a href={v.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Watch ${v.title} on ${PROVIDER_NAME[v.provider]}`}>
                  {face}
                </a>
              )}
            </div>
            <p>
              <b>{v.title}</b>
              <a href={v.url} target="_blank" rel="noopener noreferrer nofollow">
                Watch on {PROVIDER_NAME[v.provider]}
              </a>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
