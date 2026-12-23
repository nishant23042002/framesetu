"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRightIcon, PinIcon } from "@/components/ui/icons";
import { COAST, FRAME, PLACE_GEO } from "@/config/place-geo";
import { hashText } from "@/lib/art/gradients";

export type PlaceTileData = {
  slug: string;
  name: string;
  group: "raigad" | "nearby";
  art: string;
  href?: string;
};

// The map is drawn in a 100 x H box; longitude is squeezed by cos(18.5°) so distances look right.
const MAP_W = 100;
const MAP_H = Math.round(((FRAME.north - FRAME.south) / ((FRAME.east - FRAME.west) * 0.948)) * MAP_W);
const project = ([lon, lat]: [number, number]): [number, number] => [
  ((lon - FRAME.west) / (FRAME.east - FRAME.west)) * MAP_W,
  ((FRAME.north - lat) / (FRAME.north - FRAME.south)) * MAP_H,
];

type Pt = [number, number];

/** A smooth curve through the points (Catmull-Rom turned into cubic curves). */
function smooth(p: Pt[]): string {
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))] as Pt;
  const f = (n: number) => n.toFixed(1);
  const start = at(0);
  let d = `M${f(start[0])} ${f(start[1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

const COAST_XY = COAST.map(project);
const COAST_PATH = smooth(COAST_XY);
// The drawing reaches past the map's box (see .pl-svg), so the land runs on to the right edge of the stage.
const PAD = { left: 20, right: 400, y: 20 };
const LAND_PATH = `${COAST_PATH}L${MAP_W + PAD.right} ${MAP_H + PAD.y}L${MAP_W + PAD.right} ${-PAD.y}Z`;

/** Where a place's pin goes: its real position, or a stable spot along the coast when we do not know it. */
function pinFor(slug: string): [number, number] {
  const geo = PLACE_GEO[slug];
  if (geo) return project(geo);
  const at = COAST_XY[hashText(slug) % COAST_XY.length] as [number, number];
  return [at[0] + 6, at[1]];
}

/**
 * Popular locations: a coast map. The stage is the sky of the chosen place at dusk, with the Konkan coast
 * drawn over it and a pin for every place; choosing a place (pin, name, swipe) changes the sky, the pin
 * and the name. A Raigad / Nearby switch chooses the group; it is drawn only when both groups have a
 * visible place. A place links to its page only when that page exists. "Not listed?" closes the Nearby
 * list when creators can sign up (M3a).
 */
export function PlacesGrid({
  places,
  regionName,
  nearbyLabel,
  regionGroupLabel,
  browseLabel,
  browseInLabel,
  notListed,
  notListedText,
  seaLabel,
  joinHref,
}: {
  places: PlaceTileData[];
  regionName: string;
  nearbyLabel: string;
  regionGroupLabel: string;
  browseLabel: string;
  browseInLabel: string;
  notListed: string;
  notListedText: string;
  seaLabel: string;
  /** Where "Not listed?" goes; absent while creator sign-up does not exist. */
  joinHref?: string;
}) {
  const hasRaigad = places.some((p) => p.group === "raigad");
  const hasNearby = places.some((p) => p.group === "nearby");
  const [group, setGroup] = useState<"raigad" | "nearby">(hasRaigad ? "raigad" : "nearby");
  const [pick, setPick] = useState(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const shown = places.filter((p) => p.group === group);
  const index = Math.min(pick, Math.max(shown.length - 1, 0));
  const current = shown[index];
  const label = group === "raigad" ? regionName : nearbyLabel;
  if (!current) return null;

  const pins = shown.map((p) => ({ p, xy: pinFor(p.slug) }));
  // The dotted route joins the places from north to south.
  const route = [...pins].sort((a, b) => a.xy[1] - b.xy[1]).map((x) => x.xy);

  const go = (step: number) => setPick((index + step + shown.length) % shown.length);
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || shown.length < 2) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.4) go(dx < 0 ? 1 : -1);
  };

  return (
    <>
      {hasRaigad && hasNearby ? (
        <div className="sx-bar">
          <div
            className="sx-fam"
            role="group"
            aria-label={regionGroupLabel}
            style={{ "--on": group === "raigad" ? 0 : 1 } as CSSProperties}
          >
            <span className="sx-thumb" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={group === "raigad"}
              onClick={() => {
                setGroup("raigad");
                setPick(0);
              }}
            >
              {regionName}
            </button>
            <button
              type="button"
              aria-pressed={group === "nearby"}
              onClick={() => {
                setGroup("nearby");
                setPick(0);
              }}
            >
              {nearbyLabel}
            </button>
          </div>
        </div>
      ) : null}

      <div className="pl" key={group}>
        <div className="pl-stage" onPointerDown={onDown} onPointerUp={onUp}>
          <div className="pl-pic">
            {shown.map((p, i) => (
              <span
                key={p.slug}
                className={i === index ? "pl-scene on" : "pl-scene"}
                style={{ background: p.art }}
                aria-hidden="true"
              />
            ))}
            <span className="pl-shade" aria-hidden="true" />

            <div className="pl-map" aria-hidden="true">
              <svg
                className="pl-svg"
                viewBox={`${-PAD.left} ${-PAD.y} ${MAP_W + PAD.left + PAD.right} ${MAP_H + PAD.y * 2}`}
                focusable="false"
              >
                <path className="pl-land" d={LAND_PATH} />
                {[8, 5, 2.5].map((shift, i) => (
                  <path
                    key={shift}
                    className="pl-wave"
                    d={COAST_PATH}
                    style={{ transform: `translateX(-${shift}px)`, opacity: 0.12 + i * 0.09 }}
                  />
                ))}
                <path className="pl-coast" d={COAST_PATH} />
                {route.length > 1 ? <path className="pl-route" d={smooth(route)} /> : null}
              </svg>
              <span className="pl-sea">{seaLabel}</span>
              {pins.map(({ p, xy }, i) => (
                <button
                  key={p.slug}
                  type="button"
                  tabIndex={-1}
                  className={["pl-pin", i === index ? "on" : "", xy[0] > 60 ? "flip" : ""]
                    .filter(Boolean)
                    .join(" ")}
                  style={
                    { left: `${(xy[0] / MAP_W) * 100}%`, top: `${(xy[1] / MAP_H) * 100}%` } as CSSProperties
                  }
                  onClick={() => setPick(i)}
                >
                  <span className="pl-dot" />
                  <span className="pl-tag">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pl-info" key={current.slug}>
            <p className="pl-k">
              <PinIcon aria-hidden="true" />
              {label} · {String(index + 1).padStart(2, "0")} / {String(shown.length).padStart(2, "0")}
            </p>
            <h3 className="pl-name">{current.name}</h3>
            {current.href ? (
              <Link
                className="pl-cta"
                href={current.href}
                aria-label={browseInLabel.replace("{name}", current.name)}
              >
                {browseLabel}
                <ArrowRightIcon aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>

        <div className="pl-tabs" role="group" aria-label={regionName}>
          {shown.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              className="pl-tab"
              aria-pressed={i === index}
              onClick={() => setPick(i)}
            >
              <span className="pl-tn">{String(i + 1).padStart(2, "0")}</span>
              {p.name}
            </button>
          ))}
          {group === "nearby" && joinHref ? (
            <Link className="pl-tab pl-tab-req" href={joinHref} aria-label={`${notListed} ${notListedText}`}>
              {notListed}
            </Link>
          ) : null}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {current.name}
        </p>
      </div>
    </>
  );
}
