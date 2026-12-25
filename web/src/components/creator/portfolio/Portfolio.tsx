"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { addVideoAction, deletePhotoAction, reorderItemsAction, setCoverAction, updatePhotoAltAction } from "@/app/[lang]/(portal)/creator/actions";
import { useSlide } from "@/components/creator/my-page/useSlide";
import { parseVideoLink, PROVIDER_NAME, type VideoProvider } from "@/lib/creators/video-link";
import { PhotoUploader } from "./PhotoUploader";

export type Item = {
  id: string;
  video: { provider: VideoProvider; url: string } | null;
  status: string;
  title: string;
  picture: string | null;
  reason: string | null;
};

const STATUS: Record<string, { label: string; tone: "ok" | "wait" | "bad" }> = {
  approved: { label: "On your page", tone: "ok" },
  pending: { label: "With the team", tone: "wait" },
  processing: { label: "With the team", tone: "wait" },
  uploading: { label: "Not finished", tone: "wait" },
  rejected: { label: "Not approved", tone: "bad" },
};

type Tab = "photos" | "videos";

/**
 * The creator's portfolio: photos and video links, in the order customers see them. Changing the order is its
 * own mode, so the everyday view stays calm; every change says what happened.
 */
export function Portfolio({ items, coverId, min }: { items: Item[]; coverId: string | null; min: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("photos");
  const [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null);
  const [arranging, setArranging] = useState(false);
  // The order on screen, ahead of the server while a move is being saved.
  const [order, setOrder] = useState<{ from: string; ids: string[] } | null>(null);
  const [, start] = useTransition();

  const photos = items.filter((i) => !i.video);
  const videos = items.filter((i) => i.video);
  const list = tab === "photos" ? photos : videos;
  const key = list.map((i) => i.id).join();
  const ids = order?.from === key ? order.ids : list.map((i) => i.id);
  const shown = ids.map((id) => list.find((i) => i.id === id)).filter((i): i is Item => !!i);
  const approved = photos.filter((i) => i.status === "approved");
  const cover = approved.some((i) => i.id === coverId) ? coverId : (approved[0]?.id ?? null);
  const counted = photos.filter((i) => i.status !== "rejected").length;

  const grid = useRef<HTMLUListElement>(null);
  const drag = useRef<string | null>(null);
  useSlide(grid, ids.join());

  useEffect(() => {
    const open = () => window.location.hash === "#videos" && setTab("videos");
    const frame = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", open);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), toast.bad ? 6000 : 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const say = (text: string, bad = false) => setToast({ text, bad });
  const change = (work: () => Promise<{ ok: boolean; error?: string }>, done: string) =>
    start(async () => {
      const r = await work();
      if (!r.ok) say(r.error ?? "That did not work. Please try again.", true);
      else say(done);
      router.refresh();
    });

  function move(id: string, to: number) {
    const from = ids.indexOf(id);
    if (from < 0 || to < 0 || to >= ids.length || to === from) return;
    const next = ids.slice();
    next.splice(from, 1);
    next.splice(to, 0, id);
    setOrder({ from: key, ids: next });
    change(() => reorderItemsAction(next), "Order saved");
  }

  const pick = (t: Tab) => {
    setTab(t);
    setArranging(false);
    setOrder(null);
  };

  return (
    <div className="sf">
      <header className="sx-head">
        <div>
          <h1>Portfolio</h1>
          <p>Your photos and videos, in the order customers see them.</p>
        </div>
      </header>

      <div className="sf-tabs" role="tablist" aria-label="Kind of work">
        {(["photos", "videos"] as const).map((t) => (
          <button key={t} type="button" role="tab" id={`sf-tab-${t}`} aria-selected={tab === t} aria-controls="sf-panel" onClick={() => pick(t)}>
            {t === "photos" ? "Photos" : "Videos"}
            <em>{t === "photos" ? photos.length : videos.length}</em>
          </button>
        ))}
      </div>

      <div role="tabpanel" id="sf-panel" aria-labelledby={`sf-tab-${tab}`} className="sf-panel" key={tab}>
        {tab === "photos" ? (
          <PhotoUploader
            onUploaded={(n) => {
              say(n === 1 ? "Photo added. The team will look at it soon." : `${n} photos added. The team will look at them soon.`);
              router.refresh();
            }}
          />
        ) : (
          <AddVideo
            onAdded={() => {
              say("Video added. The team will look at it soon.");
              router.refresh();
            }}
          />
        )}

        {list.length ? (
          <>
            <div className="sf-bar">
              <p>
                {tab === "photos"
                  ? counted < min
                    ? `${counted} of ${min} photos needed to send your page`
                    : `${approved.length} on your page, ${photos.filter((i) => i.status === "pending" || i.status === "processing").length} with the team`
                  : `${videos.filter((i) => i.status === "approved").length} on your page, ${videos.filter((i) => i.status === "pending").length} with the team`}
              </p>
              {list.length > 1 ? (
                <button type="button" className={`sx-btn ${arranging ? "sx-primary" : "sx-quiet"}`} aria-pressed={arranging} onClick={() => setArranging((a) => !a)}>
                  {arranging ? "Done" : "Change order"}
                </button>
              ) : null}
            </div>
            <ul ref={grid} className="sf-grid" data-kind={tab} data-arranging={arranging ? "" : undefined}>
              {shown.map((item, i) => (
                <Card
                  key={item.id}
                  item={item}
                  index={i}
                  total={shown.length}
                  isCover={item.id === cover}
                  arranging={arranging}
                  onMove={(to) => move(item.id, to)}
                  onDragStart={() => (drag.current = item.id)}
                  onDrop={() => drag.current && move(drag.current, i)}
                  onCover={() => change(() => setCoverAction(item.id), "This is your cover photo now")}
                  onTitle={(text) => change(() => updatePhotoAltAction(item.id, text), "Description saved")}
                  onRemove={() => change(() => deletePhotoAction(item.id), item.video ? "Video removed" : "Photo removed")}
                />
              ))}
            </ul>
          </>
        ) : (
          <div className="sf-none">
            <div aria-hidden="true" data-kind={tab}>
              <i />
              <i />
              <i />
              <i />
            </div>
            <p>
              <b>{tab === "photos" ? "No photos yet" : "No videos yet"}</b>
              {tab === "photos"
                ? `Add your best work first. A page needs ${min} photos before it can be sent to the team.`
                : "If you make films or reels, paste a link above. Videos are optional."}
            </p>
          </div>
        )}
      </div>

      <div className="mp-toast-spot" role="status">
        {toast ? (
          <div className="mp-toast" data-bad={toast.bad ? "" : undefined} key={toast.text}>
            <span>{toast.text}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AddVideo({ onAdded }: { onAdded: () => void }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const found = parseVideoLink(url);

  function submit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      setError("");
      const r = await addVideoAction({ url, title });
      if (!r.ok) return setError(r.error);
      setUrl("");
      setTitle("");
      onAdded();
    });
  }

  return (
    <form className="sx-card sf-video-add" onSubmit={submit} aria-label="Add a video">
      <label className="sf-field">
        <span>Video link</span>
        <input type="url" inputMode="url" value={url} placeholder="https://youtu.be/…" onChange={(e) => setUrl(e.target.value)} />
        <small>{url.trim() ? (found ? `${PROVIDER_NAME[found.provider]} video found` : "Paste the link of one video") : "From YouTube, Vimeo or Instagram"}</small>
      </label>
      <label className="sf-field">
        <span>Title</span>
        <input value={title} maxLength={300} placeholder="Aditi and Rahul, wedding film" onChange={(e) => setTitle(e.target.value)} />
        <small>What a customer will see under it</small>
      </label>
      <button type="submit" className="sx-btn sx-primary" disabled={busy || !found || title.trim().length < 3}>
        {busy ? "Adding…" : "Add video"}
      </button>
      {error ? (
        <p role="alert" className="sf-bad">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function Card({
  item,
  index,
  total,
  isCover,
  arranging,
  onMove,
  onDragStart,
  onDrop,
  onCover,
  onTitle,
  onRemove,
}: {
  item: Item;
  index: number;
  total: number;
  isCover: boolean;
  arranging: boolean;
  onMove: (to: number) => void;
  onDragStart: () => void;
  onDrop: () => void;
  onCover: () => void;
  onTitle: (text: string) => void;
  onRemove: () => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "remove">("view");
  const [text, setText] = useState(item.title);
  const state = STATUS[item.status] ?? { label: item.status, tone: "wait" as const };
  const name = item.title || (item.video ? "video" : "photo");

  return (
    <li
      data-flip={item.id}
      data-s={item.status}
      draggable={arranging}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragOver={(e) => arranging && e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
    >
      <div className="sf-pic">
        {item.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.picture} alt="" loading="lazy" draggable={false} />
        ) : (
          <span className="sf-noimg">{item.video ? PROVIDER_NAME[item.video.provider] : "Being prepared"}</span>
        )}
        {item.video ? <span className="sf-play" aria-hidden="true" /> : null}
        <span className="sf-badge" data-tone={state.tone}>
          {state.label}
        </span>
        {isCover ? <span className="sf-cover">Cover</span> : null}
        {arranging ? <span className="sf-num">{index + 1}</span> : null}
      </div>
      <div className="sf-info">
        {mode === "edit" ? (
          <form
            className="sf-edit"
            onSubmit={(e) => {
              e.preventDefault();
              onTitle(text);
              setMode("view");
            }}
          >
            <input aria-label="Description" value={text} maxLength={300} autoFocus onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="sx-btn sx-primary" disabled={text.trim().length < 3}>
              Save
            </button>
            <button type="button" className="sx-btn sx-tint" onClick={() => setMode("view")}>
              Cancel
            </button>
          </form>
        ) : (
          <p className="sf-title">{item.title || "No description"}</p>
        )}
        {item.reason ? <p className="sf-bad">{item.reason}</p> : null}

        {arranging ? (
          <div className="sf-acts">
            <button type="button" aria-label={`Move ${name} earlier`} disabled={index === 0} onClick={() => onMove(index - 1)}>
              Earlier
            </button>
            <button type="button" aria-label={`Move ${name} later`} disabled={index === total - 1} onClick={() => onMove(index + 1)}>
              Later
            </button>
          </div>
        ) : mode === "remove" ? (
          <div className="sf-acts" data-ask="">
            <span>Remove for good?</span>
            <button type="button" data-danger="" onClick={onRemove}>
              Yes, remove
            </button>
            <button type="button" autoFocus onClick={() => setMode("view")}>
              Keep
            </button>
          </div>
        ) : mode === "view" ? (
          <div className="sf-acts">
            <button
              type="button"
              aria-label={`Edit the description of ${name}`}
              onClick={() => {
                setText(item.title);
                setMode("edit");
              }}
            >
              Edit
            </button>
            {item.video ? (
              <a href={item.video.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${name} on ${PROVIDER_NAME[item.video.provider]}`}>
                Open
              </a>
            ) : item.status === "approved" && !isCover ? (
              <button type="button" aria-label={`Use ${name} as cover`} onClick={onCover}>
                Make cover
              </button>
            ) : null}
            <button type="button" aria-label={`Remove ${name}`} onClick={() => setMode("remove")}>
              Remove
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}
