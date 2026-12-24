"use client";

import { useState } from "react";
import { saveProfileAction } from "@/app/[lang]/(portal)/creator/actions";
import type { Profile } from "@/config/creator-studio";
import {
  AboutBlock,
  ExtrasBlock,
  GearBlock,
  LinksBlock,
  NamesBlock,
  OfferBlock,
  PhonesBlock,
  PriceBlock,
  ServicesBlock,
  TeachBlock,
  WhereBlock,
} from "@/components/studio/studio-blocks";
import { StudioContext } from "@/components/studio/studio-context";

/** The creator's profile editor. The same blocks as the Creator Studio, saved to the database. */
export function ProfileEditor({ initial, year }: { initial: { profile: Profile; services: string[]; styles: string[] }; year: number }) {
  const [p, setP] = useState<Profile>(initial.profile);
  const [services, setServices] = useState(initial.services);
  const [styles, setStyles] = useState(initial.styles);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setMsg(null);
    setP((x) => ({ ...x, [k]: v }));
  };
  const ctx = {
    year, p, set, services, setServices, styles, setStyles,
    albums: [], setAlbums: () => undefined, photoSet: true, setPhotoSet: () => undefined, coverSet: true, setCoverSet: () => undefined,
  };

  async function save() {
    setBusy(true);
    setMsg(null);
    const res = await saveProfileAction({ profile: p, services, styles });
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error });
  }

  return (
    <StudioContext.Provider value={ctx}>
      <section className="cs-panel">
        <h2>Your profile</h2>
        <p className="cs-lead">This is what customers read on your page. Save when you are done; you can change it any time.</p>
        <div className="cs-block cs-top0"><h3>What you do</h3><OfferBlock /></div>
        <div className="cs-block"><h3>Names</h3><NamesBlock /></div>
        <div className="cs-block"><h3>Contact numbers</h3><PhonesBlock /></div>
        <WhereBlock />
        <div className="cs-block"><h3>Services and style</h3><ServicesBlock /></div>
        <PriceBlock />
        <AboutBlock />
        <GearBlock />
        <TeachBlock />
        <ExtrasBlock />
        <div className="cs-block"><h3>Links</h3><LinksBlock /></div>
        <div className="cs-setup-foot">
          {msg ? <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "cs-saved" : "cs-error"}>{msg.text}</p> : null}
          <span className="cs-sp" />
          <button type="button" className="cs-go" disabled={busy || p.business.trim().length < 2 || p.crafts.length === 0} onClick={save}>
            {busy ? "Saving…" : "Save my profile"}
          </button>
        </div>
      </section>
    </StudioContext.Provider>
  );
}
