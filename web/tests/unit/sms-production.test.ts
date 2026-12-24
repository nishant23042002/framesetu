import { describe, expect, it } from "vitest";
import { effectiveSmsProvider } from "@/lib/otp/channels";
import { DeliveryError } from "@/lib/otp/provider";
import { HttpGatewaySms } from "@/lib/otp/providers/http-gateway";
import { TwilioSms } from "@/lib/otp/providers/twilio";
import { readGatewayConfig, readTwilioConfig, realProviderReady, renderTemplate } from "@/lib/otp/sms-config";

const SID = "AC" + "a".repeat(32);
const MG = "MG" + "b".repeat(32);
const twilioEnv = { TWILIO_ACCOUNT_SID: SID, TWILIO_AUTH_TOKEN: "x".repeat(32), TWILIO_MESSAGING_SERVICE_SID: MG };
const gatewayEnv: Record<string, string> = {
  SMS_GATEWAY_URL: "https://gateway.example/send",
  SMS_GATEWAY_HEADERS: '{"authkey":"secret-key"}',
  SMS_GATEWAY_BODY: '{"template_id":"T1","mobile":"{phone10}","otp":"{code}","text":"{message}"}',
  SMS_GATEWAY_OK_PATH: "type",
  SMS_GATEWAY_OK_VALUE: "success",
};

type Call = { url: string; init: RequestInit };
function fakeFetch(status: number, body: unknown = {}) {
  const calls: Call[] = [];
  const doFetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  };
  return { calls, doFetch };
}

describe("settings for the real SMS companies", () => {
  it("accepts complete Twilio settings and refuses incomplete ones", () => {
    expect(readTwilioConfig(twilioEnv)).not.toBeNull();
    expect(readTwilioConfig({ ...twilioEnv, TWILIO_MESSAGING_SERVICE_SID: undefined })).toBeNull(); // no sender
    expect(readTwilioConfig({ ...twilioEnv, TWILIO_MESSAGING_SERVICE_SID: undefined, TWILIO_FROM: "+15550001111" })).not.toBeNull();
    expect(readTwilioConfig({ ...twilioEnv, TWILIO_ACCOUNT_SID: "nope" })).toBeNull();
  });

  it("accepts a gateway described in settings, and refuses a plain-http address or a broken body", () => {
    expect(readGatewayConfig(gatewayEnv)).not.toBeNull();
    expect(readGatewayConfig({ ...gatewayEnv, SMS_GATEWAY_URL: "http://gateway.example/send" })).toBeNull();
    expect(readGatewayConfig({ ...gatewayEnv, SMS_GATEWAY_BODY: "not json" })).toBeNull();
    expect(readGatewayConfig({ ...gatewayEnv, SMS_GATEWAY_HEADERS: "[1]" })).toBeNull();
  });

  it("a real provider counts as in use in production only when complete", () => {
    expect(effectiveSmsProvider(true, "twilio", realProviderReady("twilio", twilioEnv))).toBe("twilio");
    expect(effectiveSmsProvider(true, "twilio", realProviderReady("twilio", {}))).toBe("none");
    expect(effectiveSmsProvider(true, "gateway", realProviderReady("gateway", gatewayEnv))).toBe("gateway");
    expect(effectiveSmsProvider(true, "dev-outbox", true)).toBe("none");
    expect(effectiveSmsProvider(true, undefined, true)).toBe("none");
  });

  it("fills the message template with the code", () => {
    expect(renderTemplate("Code {code}. Code again {code}.", "123456")).toBe("Code 123456. Code again 123456.");
  });
});

describe("Twilio delivery", () => {
  const send = (f: ReturnType<typeof fakeFetch>) =>
    new TwilioSms(readTwilioConfig(twilioEnv)!, f.doFetch).send({ phone: "+919876543210", code: "482913" });

  it("posts the message to the Messages API with the account and the Messaging Service", async () => {
    const f = fakeFetch(201, { sid: "SM1" });
    await send(f);
    const call = f.calls[0]!;
    expect(call.url).toBe(`https://api.twilio.com/2010-04-01/Accounts/${SID}/Messages.json`);
    expect(call.init.method).toBe("POST");
    const form = call.init.body as URLSearchParams;
    expect(form.get("To")).toBe("+919876543210");
    expect(form.get("MessagingServiceSid")).toBe(MG);
    expect(form.get("Body")).toContain("482913");
    expect(form.get("ValidityPeriod")).toBe("300");
    expect((call.init.headers as Record<string, string>).Authorization).toMatch(/^Basic /);
  });

  it("tells a bad number from a busy company, and never leaks the code or the number", async () => {
    await expect(send(fakeFetch(400, { code: 21211 }))).rejects.toMatchObject({ retryable: false, message: expect.stringContaining("cannot receive") });
    await expect(send(fakeFetch(503))).rejects.toMatchObject({ retryable: true });
    await expect(send(fakeFetch(429))).rejects.toMatchObject({ retryable: true });
    await expect(send(fakeFetch(401))).rejects.toMatchObject({ retryable: false });
    for (const status of [400, 401, 503]) {
      const err = await send(fakeFetch(status, { code: 1, message: "to +919876543210 code 482913" })).then(() => new Error("it should have failed"), (e: DeliveryError) => e);
      expect(String(err.message)).not.toMatch(/482913|9876543210|AC[a-f0-9]{32}/);
    }
  });

  it("treats a network failure as worth retrying", async () => {
    const boom = new TwilioSms(readTwilioConfig(twilioEnv)!, async () => {
      throw new Error("socket hang up");
    });
    await expect(boom.send({ phone: "+919876543210", code: "111111" })).rejects.toMatchObject({ retryable: true });
  });
});

describe("gateway delivery", () => {
  const send = (f: ReturnType<typeof fakeFetch>, env = gatewayEnv) =>
    new HttpGatewaySms(readGatewayConfig(env)!, f.doFetch).send({ phone: "+919876543210", code: "482913" });

  it("sends the request written in settings, with the code and number put in", async () => {
    const f = fakeFetch(200, { type: "success" });
    await send(f);
    const call = f.calls[0]!;
    expect(call.url).toBe("https://gateway.example/send");
    expect((call.init.headers as Record<string, string>).authkey).toBe("secret-key");
    const body = JSON.parse(call.init.body as string);
    expect(body).toMatchObject({ template_id: "T1", mobile: "9876543210", otp: "482913" });
    expect(body.text).toContain("482913");
  });

  it("can send the same thing as a form", async () => {
    const f = fakeFetch(200, { type: "success" });
    await send(f, { ...gatewayEnv, SMS_GATEWAY_CONTENT_TYPE: "form" });
    expect(String(f.calls[0]!.init.body)).toContain("otp=482913");
  });

  it("notices a failure hidden inside a 200 answer", async () => {
    await expect(send(fakeFetch(200, { type: "error", message: "bad template" }))).rejects.toMatchObject({ retryable: false });
  });

  it("separates busy from refused, and keeps secrets out of errors", async () => {
    await expect(send(fakeFetch(502))).rejects.toMatchObject({ retryable: true });
    await expect(send(fakeFetch(403))).rejects.toMatchObject({ retryable: false });
    const err = await send(fakeFetch(500, "482913 secret-key")).then(() => new Error("it should have failed"), (e: DeliveryError) => e);
    expect(String(err.message)).not.toMatch(/482913|secret-key|9876543210/);
  });
});
