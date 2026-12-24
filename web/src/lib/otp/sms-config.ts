/**
 * Settings for the real SMS companies, read from the environment. Plain functions of an object (no secrets are
 * read here by magic), so they are tested without a server. Two ways to deliver a code in production:
 *
 *   twilio    Twilio's Messages API. Needs the account, a key and a sender (a Messaging Service is best in India,
 *             where the sender and the message text must also be registered on the telecom DLT system).
 *   gateway   Any Indian SMS gateway (MSG91, Fast2SMS, Gupshup and others) that takes an HTTPS request: the address,
 *             headers and body are written in settings with {code}, {phone}, {phone10} and {message} placeholders,
 *             so a new company is a settings change, not new code. Check the request against that company's own
 *             current documentation before going live.
 *
 * The text of the message must match the template registered on DLT exactly: SMS_TEMPLATE.
 */
export type EnvLike = Record<string, string | undefined>;

export const DEFAULT_SMS_TEMPLATE = "Your FRAMESETU code is {code}. It works for 5 minutes. Do not share it with anyone.";

export type TwilioConfig = {
  accountSid: string;
  authToken: string;
  /** One of these two is set. A Messaging Service is preferred. */
  messagingServiceSid?: string;
  from?: string;
  template: string;
};

export type GatewayConfig = {
  url: string;
  headers: Record<string, string>;
  /** The request body with placeholders in its text values (a JSON object, written as text). */
  body: string;
  contentType: "json" | "form";
  /** Where in the answer the company says it worked, like "type", and the value that means yes, like "success". */
  okPath?: string;
  okValue?: string;
  template: string;
};

const clean = (v: string | undefined) => (v ?? "").trim();

export function readTwilioConfig(env: EnvLike): TwilioConfig | null {
  const accountSid = clean(env.TWILIO_ACCOUNT_SID);
  const authToken = clean(env.TWILIO_AUTH_TOKEN);
  const messagingServiceSid = clean(env.TWILIO_MESSAGING_SERVICE_SID) || undefined;
  const from = clean(env.TWILIO_FROM) || undefined;
  if (!/^AC[0-9a-fA-F]{32}$/.test(accountSid) || authToken.length < 16) return null;
  if (!messagingServiceSid && !from) return null;
  if (messagingServiceSid && !/^MG[0-9a-fA-F]{32}$/.test(messagingServiceSid)) return null;
  return { accountSid, authToken, messagingServiceSid, from, template: clean(env.SMS_TEMPLATE) || DEFAULT_SMS_TEMPLATE };
}

export function readGatewayConfig(env: EnvLike): GatewayConfig | null {
  const url = clean(env.SMS_GATEWAY_URL);
  const body = clean(env.SMS_GATEWAY_BODY);
  if (!/^https:\/\//.test(url) || !body) return null;
  let headers: Record<string, string> = {};
  if (clean(env.SMS_GATEWAY_HEADERS)) {
    try {
      const parsed: unknown = JSON.parse(env.SMS_GATEWAY_HEADERS!);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      headers = Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, String(v)]));
    } catch {
      return null;
    }
  }
  try {
    const parsedBody: unknown = JSON.parse(body);
    if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) return null;
  } catch {
    return null;
  }
  const template = clean(env.SMS_TEMPLATE) || DEFAULT_SMS_TEMPLATE;
  return {
    url,
    headers,
    body,
    contentType: clean(env.SMS_GATEWAY_CONTENT_TYPE) === "form" ? "form" : "json",
    okPath: clean(env.SMS_GATEWAY_OK_PATH) || undefined,
    okValue: clean(env.SMS_GATEWAY_OK_VALUE) || undefined,
    template,
  };
}

/** True when the named real provider has everything it needs. */
export function realProviderReady(choice: string | undefined, env: EnvLike): boolean {
  if (choice === "twilio") return readTwilioConfig(env) !== null;
  if (choice === "gateway") return readGatewayConfig(env) !== null;
  return false;
}

/** The message text for a code. */
export function renderTemplate(template: string, code: string): string {
  return template.replaceAll("{code}", code);
}
