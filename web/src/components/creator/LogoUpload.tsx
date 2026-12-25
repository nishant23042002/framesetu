"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeLogoAction, setLogoAction } from "@/app/[lang]/(portal)/creator/actions";

/** Shrinks the chosen picture to a 512px square WebP on the phone, so even a large photo uploads in a moment. */
async function square(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  canvas.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 512, 512);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/webp", 0.85));
}

export function LogoUpload({ url, name }: { url: string | null; name: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [busy, start] = useTransition();
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "FS";

  const choose = (file: File | undefined) => {
    if (!file) return;
    start(async () => {
      setMsg("");
      try {
        const form = new FormData();
        form.set("logo", await square(file), "logo.webp");
        const r = await setLogoAction(form);
        if (!r.ok) return setMsg(r.error);
        router.refresh();
      } catch {
        setMsg("That file is not a picture we can read. Please use a JPG, PNG or WebP.");
      }
    });
  };
  const remove = () =>
    start(async () => {
      const r = await removeLogoAction();
      if (!r.ok) return setMsg(r.error);
      router.refresh();
    });

  return (
    <section className="ch-card ch-logo">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" width={88} height={88} />
      ) : (
        <span className="ch-logo-ph" aria-hidden="true">{initials}</span>
      )}
      <div>
        <h2>Profile photo or business logo</h2>
        <p className="ch-fine">Shown on your page next to your name. A clear square picture works best.</p>
        <div className="ch-logo-act">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => choose(e.target.files?.[0])} />
          <button type="button" className="ch-btn" onClick={() => input.current?.click()} disabled={busy}>{busy ? "Uploading…" : url ? "Change picture" : "Add a picture"}</button>
          {url ? <button type="button" className="ch-btn ch-btn-quiet" onClick={remove} disabled={busy}>Remove</button> : null}
        </div>
        {msg ? <p className="ch-err" role="alert">{msg}</p> : null}
      </div>
    </section>
  );
}
