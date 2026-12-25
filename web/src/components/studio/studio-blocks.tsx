"use client";

import { useState } from "react";
import {
  CRAFTS,
  GEAR_SUGGEST,
  LANGUAGES,
  extrasFor,
  servicesFor,
  stylesFor,
  ALL_PLACES,
  type Craft,
  type FieldDef,
} from "@/config/creator-studio";
import {
  PRICE_UNITS,
  guessUnit,
  handle,
  isAllLower,
  looksLikePhone,
  mobile10,
  parseAmount,
  rupees,
  titleCase,
  yearsSince,
} from "@/lib/studio-parse";
import { AreaPicker, Chips, Field, Ico, Switch, TagInput } from "./studio-fields";
import { useStudio } from "./studio-context";

/** What do you do? Photography, videography, makeup, salon: any mix. */
export function OfferBlock() {
  const { p, set, services, setServices, styles, setStyles } = useStudio();
  const toggle = (c: Craft) => {
    const next = p.crafts.includes(c) ? p.crafts.filter((x) => x !== c) : [...p.crafts, c];
    set("crafts", next);
    // Keep only the services and styles that still make sense.
    const okS = servicesFor(next);
    const okT = stylesFor(next);
    setServices(services.filter((s) => okS.includes(s) || !servicesFor(CRAFTS.map((x) => x.id)).includes(s)));
    setStyles(styles.filter((s) => okT.includes(s)));
  };
  return (
    <div className="cs-offer" role="group" aria-label="What do you do?">
      {CRAFTS.map((c) => (
        <button key={c.id} type="button" aria-pressed={p.crafts.includes(c.id)} onClick={() => toggle(c.id)}>
          <b>{c.label}</b>
          <span>{c.hint}</span>
        </button>
      ))}
    </div>
  );
}

export function NamesBlock() {
  const { p, set } = useStudio();
  const ownerIsPhone = looksLikePhone(p.owner);
  return (
    <div className="cs-grid">
      <Field label="Business or display name" hint="No business name? Use your own name.">
        <input value={p.business} onChange={(e) => set("business", e.target.value)} />
        {p.business && isAllLower(p.business) ? (
          <button type="button" className="cs-tidy" onClick={() => set("business", titleCase(p.business))}>
            Tidy the capital letters
          </button>
        ) : null}
      </Field>
      <Field label="Contact person" hint="The person customers will speak to.">
        <input value={p.owner} aria-invalid={ownerIsPhone || undefined} onChange={(e) => set("owner", e.target.value)} />
        {ownerIsPhone ? <span className="cs-warn">That looks like a phone number. Type a name here. Your number goes below.</span> : null}
      </Field>
    </div>
  );
}

export function PhonesBlock() {
  const { p, set } = useStudio();
  const upd = (i: number, patch: Partial<(typeof p.phones)[number]>) =>
    set("phones", p.phones.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div className="cs-phones">
      {p.phones.map((ph, i) => {
        const ok = ph.number === "" || mobile10(ph.number);
        return (
          <div key={i} className="cs-phone">
            <label className="cs-in-pre">
              <span>+91</span>
              <input
                aria-label={`Mobile number ${i + 1}`}
                inputMode="tel"
                aria-invalid={!ok || undefined}
                value={ph.number}
                onChange={(e) => upd(i, { number: e.target.value })}
                onBlur={() => {
                  const m = mobile10(ph.number);
                  if (m) upd(i, { number: m });
                }}
              />
            </label>
            <Switch on={ph.call} onChange={(v) => upd(i, { call: v })} label="Calls" />
            <Switch on={ph.whatsapp} onChange={(v) => upd(i, { whatsapp: v })} label="WhatsApp" />
            {i > 0 ? (
              <button type="button" className="cs-del" onClick={() => set("phones", p.phones.filter((_, k) => k !== i))}>Remove</button>
            ) : null}
            {!ok ? <span className="cs-warn">Enter a 10-digit mobile number.</span> : null}
          </div>
        );
      })}
      {p.phones.length < 2 ? (
        <button type="button" className="cs-add" onClick={() => set("phones", [...p.phones, { number: "", call: true, whatsapp: false }])}>+ Add a second number</button>
      ) : null}
      <Field label="Email (optional)" hint="For messages from the FrameSetu team. Not shown to customers.">
        <input type="email" inputMode="email" autoComplete="email" value={p.email} onChange={(e) => set("email", e.target.value)} />
      </Field>
      <p className="cs-note">Customers do not see your number on your page. It is shared with the customer after you reply to their enquiry.</p>
    </div>
  );
}

export function WhereBlock() {
  const { p, set } = useStudio();
  return (
    <>
      <div className="cs-block">
        <h3>Where are you based?</h3>
        <TagInput value={p.bases} onChange={(v) => set("bases", v)} label="Base town" max={2} placeholder="Type a town, press Enter (up to 2)" suggestions={ALL_PLACES} />
      </div>
      <div className="cs-block">
        <h3>Where do you work?</h3>
        <p className="cs-note cs-top0">Take a whole district or city, or just the towns you go to.</p>
        <AreaPicker value={p.areas} onChange={(v) => set("areas", v)} />
      </div>
    </>
  );
}

export function ServicesBlock() {
  const { p, services, setServices, styles, setStyles } = useStudio();
  const [own, setOwn] = useState("");
  const list = servicesFor(p.crafts);
  const custom = services.filter((s) => !list.includes(s));
  if (p.crafts.length === 0) return <p className="cs-note">Choose what you do first.</p>;
  return (
    <>
      <div className="cs-block cs-top0">
        <h3>What do you shoot or do?</h3>
        <Chips options={list} value={services} onChange={(v) => setServices([...v, ...custom.filter((c) => !v.includes(c))])} />
        {custom.length > 0 ? (
          <div className="cs-chips cs-mt">
            {custom.map((c) => (
              <button key={c} type="button" aria-pressed="true" onClick={() => setServices(services.filter((s) => s !== c))}>
                <Ico d="M5 12.5l4.5 4.5L19 7.5" size={14} />{c}
              </button>
            ))}
          </div>
        ) : null}
        <div className="cs-own">
          <input aria-label="Add a service of your own" placeholder="Something else? Type it" value={own} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (own.trim()) { setServices([...services, own.trim()]); setOwn(""); } } }} />
          <button type="button" onClick={() => { if (own.trim()) { setServices([...services, own.trim()]); setOwn(""); } }}>Add</button>
        </div>
        <p className="cs-note">Your own services are checked by the FrameSetu team before they show.</p>
      </div>
      {stylesFor(p.crafts).length > 0 ? (
        <div className="cs-block">
          <h3>Your style</h3>
          <Chips options={stylesFor(p.crafts)} value={styles} onChange={setStyles} />
        </div>
      ) : null}
    </>
  );
}

/** The starting price, and how it is counted. */
export function PriceFields() {
  const { p, set } = useStudio();
  const amount = parseAmount(p.price);
  return (
    <div className="cs-block cs-top0">
      <h3>Starting price</h3>
      <div className="cs-price">
        <Field label="Type it your way" hint={amount ? <>Customers see: <b>from {rupees(amount)} {p.unit}</b></> : "Like 30k, 30,000 or 5k per day."}>
          <input
            disabled={p.quoteOnly}
            value={p.price}
            onChange={(e) => {
              const g = guessUnit(e.target.value);
              set("price", e.target.value);
              if (g) set("unit", g);
            }}
          />
        </Field>
        <Field label="Per">
          <select disabled={p.quoteOnly} value={p.unit} onChange={(e) => set("unit", e.target.value)}>
            {PRICE_UNITS.map((u) => <option key={u}>{u}</option>)}
          </select>
        </Field>
      </div>
      <Switch on={p.quoteOnly} onChange={(v) => set("quoteOnly", v)} label="I prefer to give a quote for each job" />
      <p className="cs-note">You decide your prices. FrameSetu never sets or promises them.</p>
    </div>
  );
}

/** Since when, how big the team is, and the one-line speciality. */
export function ExperienceFields() {
  const { p, set, year: thisYear } = useStudio();
  const years = yearsSince(p.since, thisYear);
  return (
    <div className="cs-grid cs-block">
      <Field label="Working since" hint={years === null ? "The year you started." : years === 0 ? "Just started." : `That is ${years} year${years > 1 ? "s" : ""} of experience.`}>
        <select value={p.since} onChange={(e) => set("since", e.target.value)}>
          <option value="">Choose a year</option>
          {Array.from({ length: thisYear - 1994 }, (_, i) => String(thisYear - i)).map((y) => <option key={y}>{y}</option>)}
        </select>
      </Field>
      <Field label="Team size" hint="Including you.">
        <input inputMode="numeric" value={p.team} onChange={(e) => set("team", e.target.value.replace(/\D/g, ""))} />
      </Field>
      <Field label="Speciality" hint="One line, like “Candid weddings”.">
        <input value={p.speciality} onChange={(e) => set("speciality", e.target.value)} />
      </Field>
    </div>
  );
}

export function PriceBlock() {
  return (
    <>
      <PriceFields />
      <ExperienceFields />
    </>
  );
}

export function GearBlock() {
  const { p, set } = useStudio();
  if (!p.crafts.includes("photography") && !p.crafts.includes("videography")) return null;
  const g = p.gear;
  const upd = (k: keyof typeof g, v: string[]) => set("gear", { ...g, [k]: v });
  return (
    <div className="cs-block cs-top0">
      <h3>Your gear</h3>
      <p className="cs-note cs-top0">Optional, but customers like to see it. Type one at a time, or paste your whole list.</p>
      <div className="cs-gear">
        <Field label="Cameras"><TagInput value={g.cameras} onChange={(v) => upd("cameras", v)} label="Cameras" placeholder="Sony A7 IV" suggestions={GEAR_SUGGEST.cameras} /></Field>
        <Field label="Lenses"><TagInput value={g.lenses} onChange={(v) => upd("lenses", v)} label="Lenses" placeholder="85mm f1.4" suggestions={GEAR_SUGGEST.lenses} /></Field>
        <Field label="Lights and other"><TagInput value={g.lights} onChange={(v) => upd("lights", v)} label="Lights and other" placeholder="Godox flash" suggestions={GEAR_SUGGEST.lights} /></Field>
      </div>
    </div>
  );
}

/** The words about the creator, in English and Marathi. */
export function AboutTexts() {
  const { p, set } = useStudio();
  const [lang, setLang] = useState<"en" | "mr">("en");
  const text = p.about[lang];
  return (
    <>
      <div className="cs-block cs-top0">
        <div className="cs-lang" role="group" aria-label="Language of this text">
          <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
          <button type="button" aria-pressed={lang === "mr"} onClick={() => setLang("mr")}>मराठी</button>
        </div>
        <Field label="About you" hint={`${text.length}/400. Write in English, Marathi or both. Customers can switch.`}>
          <textarea rows={4} lang={lang} maxLength={400} value={text} onChange={(e) => set("about", { ...p.about, [lang]: e.target.value })} />
        </Field>
      </div>
      <Field label="In your words (optional)" hint="What your work means to you, or where you want to take it.">
        <textarea rows={3} maxLength={300} value={p.story} onChange={(e) => set("story", e.target.value)} />
      </Field>
    </>
  );
}

export function LanguageFields() {
  const { p, set } = useStudio();
  return (
    <div className="cs-block">
      <h3>Languages you speak</h3>
      <Chips options={LANGUAGES} value={p.languages} onChange={(v) => set("languages", v)} />
    </div>
  );
}

export function AboutBlock() {
  return (
    <>
      <AboutTexts />
      <LanguageFields />
    </>
  );
}

export function LinksBlock() {
  const { p, set } = useStudio();
  return (
    <div className="cs-grid">
      <Field label="Instagram" hint="Paste the link or the @name.">
        <label className="cs-in-pre"><span>@</span><input value={p.instagram} onChange={(e) => set("instagram", e.target.value)} onBlur={() => set("instagram", handle(p.instagram))} /></label>
      </Field>
      <Field label="YouTube"><input value={p.youtube} onChange={(e) => set("youtube", e.target.value)} placeholder="Channel link" /></Field>
      <Field label="Facebook"><input value={p.facebook} onChange={(e) => set("facebook", e.target.value)} placeholder="Page link" /></Field>
    </div>
  );
}

export function TeachBlock() {
  const { p, set } = useStudio();
  return (
    <div className="cs-block">
      <h3>Do you also teach?</h3>
      <Switch on={p.teaches} onChange={(v) => set("teaches", v)} label="I run courses, workshops or demonstrations" />
      {p.teaches ? (
        <div className="cs-teach">
          <Field label="About your teaching"><textarea rows={3} maxLength={300} value={p.teachNote} onChange={(e) => set("teachNote", e.target.value)} placeholder="Who it is for, and what students learn" /></Field>
          {p.courses.map((c) => (
            <div key={c.id} className="cs-row">
              <input aria-label="Course name" placeholder="Course name" value={c.name} onChange={(e) => set("courses", p.courses.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))} />
              <input aria-label="Length" placeholder="Length, like 2 months" value={c.length} onChange={(e) => set("courses", p.courses.map((x) => (x.id === c.id ? { ...x, length: e.target.value } : x)))} />
              <input aria-label="Fee" placeholder="Fee (optional)" value={c.fee} onChange={(e) => set("courses", p.courses.map((x) => (x.id === c.id ? { ...x, fee: e.target.value } : x)))} />
              <button type="button" className="cs-del" onClick={() => set("courses", p.courses.filter((x) => x.id !== c.id))}>Remove</button>
            </div>
          ))}
          <button type="button" className="cs-add" onClick={() => set("courses", [...p.courses, { id: Math.random().toString(36).slice(2, 7), name: "", length: "", fee: "" }])}>+ Add a course</button>
          <p className="cs-note">Customers who want to learn will enquire about your courses the same way.</p>
        </div>
      ) : null}
    </div>
  );
}

export function ExtrasBlock() {
  const { p, set } = useStudio();
  const defs = extrasFor(p.crafts);
  if (defs.length === 0) return null;
  const render = (f: FieldDef) => {
    const v = p.extras[f.id];
    if (f.kind === "toggle") return <Switch key={f.id} on={v === true} onChange={(x) => set("extras", { ...p.extras, [f.id]: x })} label={f.label} />;
    return <Field key={f.id} label={f.label}><input value={(v as string) ?? ""} placeholder={f.placeholder} onChange={(e) => set("extras", { ...p.extras, [f.id]: e.target.value })} /></Field>;
  };
  return (
    <div className="cs-block">
      <h3>More about your work (optional)</h3>
      <div className="cs-grid">{defs.map(render)}</div>
    </div>
  );
}
