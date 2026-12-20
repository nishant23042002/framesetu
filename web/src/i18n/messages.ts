import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";
import { createTranslator, englishMessages, type Messages, type Translate } from "./translator";

/**
 * Translations without a library: Next.js 16 gives every Server Component the language through
 * next/root-params, and the messages are plain JSON. No translation code is shipped to the browser;
 * a Client Component receives the few strings it needs as props from a Server Component.
 * (next-intl was planned in the blueprint but has no documented path for Next 16 Cache Components yet.)
 */
export type { Messages, MessageKey, Translate } from "./translator";

/** English is imported directly. Other languages become dynamic imports here when they ship. */
const loaders: Record<Locale, () => Promise<Messages>> = {
  en: async () => englishMessages,
};

/** The language of the current request (Server Components only). Unknown languages are a 404. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

export async function getTranslator(locale?: Locale): Promise<{ t: Translate; locale: Locale }> {
  const l = locale ?? (await getLocale());
  const loaded = await loaders[l]();
  return { t: createTranslator(loaded), locale: l };
}
