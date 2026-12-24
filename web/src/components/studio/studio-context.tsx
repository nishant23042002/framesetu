"use client";

import { createContext, useContext } from "react";
import type { Album, Profile } from "@/config/creator-studio";

export type StudioCtx = {
  /** The current year, passed in from the server so rendering stays steady. */
  year: number;
  p: Profile;
  set: <K extends keyof Profile>(k: K, v: Profile[K]) => void;
  services: string[];
  setServices: (v: string[]) => void;
  styles: string[];
  setStyles: (v: string[]) => void;
  albums: Album[];
  setAlbums: (v: Album[]) => void;
  photoSet: boolean;
  setPhotoSet: (v: boolean) => void;
  coverSet: boolean;
  setCoverSet: (v: boolean) => void;
};

export const StudioContext = createContext<StudioCtx | null>(null);

export function useStudio(): StudioCtx {
  const c = useContext(StudioContext);
  if (!c) throw new Error("useStudio must be used inside the Creator Studio");
  return c;
}
