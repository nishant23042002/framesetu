"use client";


import { looksLikePhone, mobile10, parseAmount } from "@/lib/studio-parse";
import {
  AboutBlock,
  GearBlock,
  LinksBlock,
  NamesBlock,
  OfferBlock,
  PhonesBlock,
  PriceBlock,
  ServicesBlock,
  TeachBlock,
  WhereBlock,
} from "./studio-blocks";
import { Ico } from "./studio-fields";
import { useStudio } from "./studio-context";
import { Wizard, type WizardStep } from "./Wizard";

/** Pictures: the cover, the profile photo, and a first few photos. Nothing is uploaded in this preview. */
function PicturesStep() {
  const { p, albums, setAlbums, photoSet, setPhotoSet, coverSet, setCoverSet } = useStudio();
  const first = albums[0];
  const total = albums.reduce((n, a) => n + a.photos, 0);
  const addPhoto = () => {
    if (first) setAlbums(albums.map((a, i) => (i === 0 ? { ...a, photos: a.photos + 1 } : a)));
    else setAlbums([{ id: "a0", name: "My best work", category: "Wedding", place: "", month: "", featured: true, consent: false, photos: 1, tone: 0 }]);
  };
  return (
    <>
      <div className="cs-pics">
        <button type="button" aria-pressed={photoSet} onClick={() => setPhotoSet(!photoSet)}>
          <span className="cs-pic-av">{photoSet ? (p.business || "?").slice(0, 2).toUpperCase() : <Ico d="M12 5v14M5 12h14" />}</span>
          <b>Profile photo or logo</b>
          <small>{photoSet ? "Added. Tap to remove." : "Your face or your logo."}</small>
        </button>
        <button type="button" aria-pressed={coverSet} onClick={() => setCoverSet(!coverSet)}>
          <span className="cs-pic-cv">{coverSet ? <i /> : <Ico d="M12 16V5m0 0l-4 4m4-4l4 4M4 19h16" />}</span>
          <b>Cover picture</b>
          <small>{coverSet ? "Added. Tap to remove." : "One of your best shots."}</small>
        </button>
      </div>
      <div className="cs-block">
        <h3>Your best photos</h3>
        <p className="cs-note cs-top0">Start with 10 to 20 of your best. You can add more any time.</p>
        <div className="cs-count">
          <b>{total}</b>
          <span>photo{total === 1 ? "" : "s"} added</span>
          <button type="button" className="cs-add" onClick={addPhoto}>+ Add a photo</button>
        </div>
        {first ? (
          <label className="cs-chk">
            <input type="checkbox" checked={first.consent} onChange={(e) => setAlbums(albums.map((a, i) => (i === 0 ? { ...a, consent: e.target.checked } : a)))} />
            <span>These are my own work, and I have permission to show the people in them.</span>
          </label>
        ) : null}
      </div>
    </>
  );
}

export function StudioSetup({ onDone, onSample, team }: { onDone: () => void; onSample: () => void; team: boolean }) {
  const { p, services, photoSet } = useStudio();
  const steps: WizardStep[] = [
    {
      id: "you",
      title: team ? "Who is this creator?" : "Tell us who you are",
      lead: "This is how customers will know you.",
      ok: () => p.crafts.length > 0 && !!p.business.trim() && !!p.owner.trim() && !looksLikePhone(p.owner),
      body: (
        <>
          <OfferBlock />
          <div className="cs-block"><NamesBlock /></div>
        </>
      ),
    },
    {
      id: "reach",
      title: "How can we reach you?",
      lead: "We use this to tell you about enquiries.",
      ok: () => !!mobile10(p.phones[0]?.number ?? ""),
      body: <PhonesBlock />,
    },
    {
      id: "where",
      title: "Where do you work?",
      lead: "Customers search by place, so list everywhere you are happy to go.",
      ok: () => p.bases.length > 0 && p.areas.length > 0,
      body: <WhereBlock />,
    },
    {
      id: "what",
      title: "What do you do?",
      lead: "Choose only what you really offer.",
      ok: () => services.length > 0,
      body: <ServicesBlock />,
    },
    {
      id: "price",
      title: "Price and experience",
      lead: "A starting price helps customers decide. You can change it any time.",
      ok: () => p.quoteOnly || parseAmount(p.price) !== null,
      body: <PriceBlock />,
    },
    {
      id: "gear",
      title: "Gear and teaching",
      lead: "Optional. Skip it if it does not apply.",
      optional: true,
      ok: () => true,
      body: (
        <>
          <GearBlock />
          <TeachBlock />
        </>
      ),
    },
    {
      id: "about",
      title: "About you",
      lead: "A few words in your own voice. Marathi is welcome.",
      optional: true,
      ok: () => true,
      body: (
        <>
          <AboutBlock />
          <div className="cs-block"><h3>Links</h3><LinksBlock /></div>
        </>
      ),
    },
    {
      id: "pics",
      title: "Show your work",
      lead: "Pictures sell. Add a profile photo, a cover and your best shots.",
      ok: () => photoSet,
      body: <PicturesStep />,
    },
  ];

  return (
    <Wizard
      eyebrow={team ? "Entering for a creator" : "Set up your page"}
      steps={steps}
      doneLabel="Finish setup"
      onDone={onDone}
      onSample={onSample}
    />
  );
}
