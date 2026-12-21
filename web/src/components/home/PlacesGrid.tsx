"use client";

import Link from "next/link";
import { useState } from "react";
import { Chip } from "@/components/ui/Chip";
import { ArrowRightIcon, PinIcon } from "@/components/ui/icons";

export type PlaceTileData = {
  slug: string;
  name: string;
  group: "raigad" | "nearby";
  art: string;
  href?: string;
};

/**
 * Popular locations: scene tiles with a Raigad / Nearby switch. On phones the tiles are a two-row swipe
 * rail. The switch is drawn only when both groups have a visible place. A tile links to its place page
 * only when that page exists. "Not listed?" appears on the Nearby tab when creators can sign up (M3a).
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
  /** Where "Not listed?" goes; absent while creator sign-up does not exist. */
  joinHref?: string;
}) {
  const hasRaigad = places.some((p) => p.group === "raigad");
  const hasNearby = places.some((p) => p.group === "nearby");
  const [group, setGroup] = useState<"raigad" | "nearby">(hasRaigad ? "raigad" : "nearby");
  const shown = places.filter((p) => p.group === group);
  const label = group === "raigad" ? regionName : nearbyLabel;

  return (
    <>
      {hasRaigad && hasNearby ? (
        <div className="chips" role="group" aria-label={regionGroupLabel} style={{ marginBottom: 20 }}>
          <Chip pressed={group === "raigad"} onClick={() => setGroup("raigad")}>
            {regionName}
          </Chip>
          <Chip pressed={group === "nearby"} onClick={() => setGroup("nearby")}>
            {nearbyLabel}
          </Chip>
        </div>
      ) : null}
      <ul className={shown.length <= 2 ? "lgrid two" : "lgrid"} tabIndex={0} aria-label={regionName}>
        {shown.map((p, i) => (
          <li key={p.slug} className={p.href ? "ltile frame is-link" : "ltile"}>
            {p.href ? (
              <Link
                className="absolute inset-0 z-[3]"
                href={p.href}
                aria-label={browseInLabel.replace("{name}", p.name)}
              />
            ) : null}
            <span className="lbg" style={{ background: p.art }} aria-hidden="true" />
            <span className="lscrim" aria-hidden="true" />
            <span className="lnum" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="linfo">
              <span className="lpin">
                <PinIcon aria-hidden="true" />
                {label}
              </span>
              <span className="lname">{p.name}</span>
              {p.href ? (
                <span className="lgo">
                  {browseLabel}
                  <ArrowRightIcon aria-hidden="true" />
                </span>
              ) : null}
            </span>
          </li>
        ))}
        {group === "nearby" && joinHref ? (
          <li className="ltile lreq is-link">
            <Link
              className="absolute inset-0 z-[3]"
              href={joinHref}
              aria-label={`${notListed} ${notListedText}`}
            />
            <span>
              <span className="lname">{notListed}</span>
              <p>{notListedText}</p>
            </span>
          </li>
        ) : null}
      </ul>
    </>
  );
}
