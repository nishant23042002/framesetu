import { Cormorant_Garamond, Montserrat } from "next/font/google";

/**
 * Type B, chosen by the owner: Cormorant Garamond for headlines (weight 500, with italic for
 * emphasis, only at 26px and above) and Montserrat for text, buttons and labels.
 * next/font downloads the files at build time and serves them from our own domain (self-hosted).
 * Devanagari families for Marathi and Hindi are added when those languages go live.
 */
export const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const montserrat = Montserrat({
  subsets: ["latin", "latin-ext"],
  variable: "--font-montserrat",
  display: "swap",
});

export const fontVariables = `${cormorant.variable} ${montserrat.variable}`;
