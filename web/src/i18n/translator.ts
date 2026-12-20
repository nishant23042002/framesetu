import en from "../../messages/en.json";

/**
 * Message lookup with no Next.js imports, so unit tests can use it. The Next-specific part
 * (which language this request is in) lives in messages.ts.
 */
export type Messages = typeof en;
export { en as englishMessages };

type Leaf<T, P extends string = ""> = T extends string
  ? P
  : { [K in keyof T & string]: Leaf<T[K], P extends "" ? K : `${P}.${K}`> }[keyof T & string];

export type MessageKey = Leaf<Messages>;
export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function createTranslator(messages: Messages): Translate {
  return (key, vars) => {
    let value: unknown = messages;
    for (const part of key.split(".")) {
      value = (value as Record<string, unknown> | undefined)?.[part];
    }
    if (typeof value !== "string") {
      // A missing key must be visible in development and tests, never silently blank.
      throw new Error(`Missing message: ${key}`);
    }
    return vars ? value.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`)) : value;
  };
}
