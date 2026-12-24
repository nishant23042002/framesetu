import { DeliveryError, type OtpMessage, type SmsProvider } from "../provider";
import { renderTemplate, type GatewayConfig } from "../sms-config";

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

const TIMEOUT_MS = 6000;

/** Replaces {code}, {phone} (E.164), {phone10} (the 10 national digits) and {message} in every text value. */
function fill(value: unknown, vars: Record<string, string>): unknown {
  if (typeof value === "string") return value.replace(/\{(code|phone|phone10|message)\}/g, (_, k: string) => vars[k] ?? "");
  if (Array.isArray(value)) return value.map((v) => fill(v, vars));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v, vars)]));
  return value;
}

function pick(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

/**
 * Delivers a code through any SMS gateway that takes one HTTPS request. What is sent is written in settings
 * (src/lib/otp/sms-config.ts), so switching company is a settings change. Success means a 2xx answer and, when
 * the company reports failures inside a 200 answer, the field named in SMS_GATEWAY_OK_PATH holding the value in
 * SMS_GATEWAY_OK_VALUE. Codes and numbers are never written to a log or an error message.
 */
export class HttpGatewaySms implements SmsProvider {
  readonly id = "gateway";

  constructor(
    private readonly config: GatewayConfig,
    private readonly doFetch: FetchLike = fetch,
  ) {}

  async send(message: OtpMessage): Promise<void> {
    const digits = message.phone.replace(/^\+/, "");
    const vars = {
      code: message.code,
      phone: message.phone,
      phone10: digits.replace(/^91/, "").slice(-10),
      message: renderTemplate(this.config.template, message.code),
    };
    const payload = fill(JSON.parse(this.config.body), vars) as Record<string, unknown>;
    const headers: Record<string, string> = { ...this.config.headers };
    let body: string;
    if (this.config.contentType === "form") {
      body = new URLSearchParams(Object.entries(payload).map(([k, v]) => [k, String(v)])).toString();
      headers["Content-Type"] = "application/x-www-form-urlencoded";
    } else {
      body = JSON.stringify(payload);
      headers["Content-Type"] = "application/json";
    }

    let response: Response;
    try {
      response = await this.doFetch(this.config.url, { method: "POST", headers, body, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      throw new DeliveryError("The SMS company could not be reached", true);
    }

    if (response.status === 429 || response.status >= 500) throw new DeliveryError("The SMS company is busy. Try again in a moment", true);
    if (response.status === 401 || response.status === 403) throw new DeliveryError("The SMS company refused our account details", false);
    if (!response.ok) throw new DeliveryError("The SMS company refused the message", false);

    if (this.config.okPath && this.config.okValue !== undefined) {
      let answer: unknown;
      try {
        answer = await response.json();
      } catch {
        throw new DeliveryError("The SMS company gave an answer we could not read", true);
      }
      const got = String(pick(answer, this.config.okPath) ?? "");
      if (got.toLowerCase() !== this.config.okValue.toLowerCase()) {
        throw new DeliveryError("The SMS company did not accept the message", false);
      }
    }
  }
}
