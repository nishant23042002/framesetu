import { Bricolage_Grotesque, Geist, Instrument_Serif } from "next/font/google";

/**
 * Type for the fresh redesign (2026-12). Nothing here is final; swap a family and the whole site follows.
 *  - Bricolage Grotesque: headlines and big menu type. Variable weight and optical size, so large text is
 *    tight and characterful and small text stays open.
 *  - Geist: text, buttons, labels.
 *  - Instrument Serif (italic only): the one accent word in a headline.
 * next/font downloads the files at build time and serves them from our own domain (self-hosted).
 * Devanagari families for Marathi and Hindi are added when those languages go live.
 */
export const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: "variable",
  axes: ["opsz"],
  variable: "--font-bricolage",
  display: "swap",
});

export const geist = Geist({
  subsets: ["latin", "latin-ext"],
  weight: "variable",
  variable: "--font-geist",
  display: "swap",
});

export const instrument = Instrument_Serif({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["italic"],
  variable: "--font-instrument",
  display: "swap",
});

export const fontVariables = `${bricolage.variable} ${geist.variable} ${instrument.variable}`;
