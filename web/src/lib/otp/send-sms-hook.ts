import { z } from "zod";
import { DeliveryError, type SmsProvider } from "./provider";
import { OTP_RULES, buckets } from "./rules";

/**
 * The logic behind POST /api/hooks/send-sms, with everything it touches passed in, so it can be tested
 * without a server. Supabase Auth calls the route with a signed request every time it makes a phone
 * code. The route:
 *
 *   1. checks the signature (standard-webhooks), so only our own Supabase can ask for a delivery;
 *   2. limits codes to 5 an hour per number (the direct door to Supabase Auth is public, so this
 *      limit has to live here and not only in the sign-in form);
 *   3. starts the wrong-tries count over for the new code;
 *   4. hands the code to the SmsProvider.
 *
 * Supabase expects a 2xx answer on success. On failure it expects { error: { http_code, message } }.
 */
const payloadSchema = z.object({
  user: z.object({
    id: z.string(),
    phone: z.string().min(6),
    email: z.string().nullish(),
  }),
  sms: z.object({ otp: z.string().regex(/^\d{4,10}$/) }),
});

export type HookDeps = {
  /** Throws when the signature is wrong. Returns the parsed JSON when it is right. */
  verify: (body: string, headers: Record<string, string>) => unknown;
  /** public.check_rate_limit: true while the bucket is within its limit. */
  rateLimit: (bucket: string, max: number, windowSeconds: number) => Promise<boolean>;
  /** public.clear_rate_limit. */
  clearRateLimit: (bucket: string) => Promise<void>;
  /** Notes when the code went out (the app refuses a code older than 5 minutes). */
  recordIssue: (target: string) => Promise<void>;
  /** Called lazily so a missing provider fails the request, not the whole app. */
  getProvider: () => SmsProvider;
};

export type HookResult = { status: number; body: unknown };

function fail(status: number, message: string): HookResult {
  return { status, body: { error: { http_code: status, message } } };
}

/** Supabase stores the number without "+"; the rest of the app uses E.164. */
export function toE164(phone: string): string {
  return `+${phone.replace(/^\+/, "")}`;
}

export async function handleSendSmsHook(
  request: { body: string; headers: Record<string, string> },
  deps: HookDeps,
): Promise<HookResult> {
  let verified: unknown;
  try {
    verified = deps.verify(request.body, request.headers);
  } catch {
    return fail(401, "The request is not signed correctly");
  }

  const parsed = payloadSchema.safeParse(verified);
  if (!parsed.success) return fail(400, "The request has an unexpected shape");
  const { user, sms } = parsed.data;
  const phone = toE164(user.phone);

  const allowed = await deps.rateLimit(buckets.send(phone), OTP_RULES.maxCodesPerHour, 3600);
  if (!allowed) return fail(429, "Too many codes were requested for this number. Try again in an hour.");

  // A new code means a fresh set of tries.
  await deps.clearRateLimit(buckets.tries(phone));

  try {
    await deps.getProvider().send({ phone, code: sms.otp, email: user.email ?? null });
  } catch (error) {
    if (error instanceof DeliveryError) {
      return fail(error.retryable ? 503 : 422, error.message);
    }
    return fail(500, "The code could not be delivered");
  }

  await deps.recordIssue(phone);
  return { status: 200, body: {} };
}
