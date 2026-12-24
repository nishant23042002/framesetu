import { NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";
import { env } from "@/config/env";
import { recordOtpIssue } from "@/lib/otp/issues";
import { otpLimitsOn } from "@/lib/otp/limits";
import { getSmsProvider } from "@/lib/otp/registry";
import { handleSendSmsHook } from "@/lib/otp/send-sms-hook";
import { createAdminSupabase } from "@/lib/supabase/admin";

/**
 * Supabase "Send SMS" hook. Supabase Auth calls this address (supabase/config.jsonc, auth.hook.send_sms)
 * whenever it makes a phone sign-in code. The request is signed with the shared secret
 * (SEND_SMS_HOOK_SECRET); an unsigned or wrongly signed request gets a 401 and nothing is sent.
 * The logic is in src/lib/otp/send-sms-hook.ts.
 */
export async function POST(request: Request) {
  const secret = env.SEND_SMS_HOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: { http_code: 500, message: "SEND_SMS_HOOK_SECRET is not set (web/.env.example)" } },
      { status: 500 },
    );
  }

  const body = await request.text();
  const headers = Object.fromEntries(request.headers);
  // Supabase shows the secret as "v1,whsec_<base64>"; the library wants the base64 part.
  const webhook = new Webhook(secret.replace("v1,whsec_", ""));
  const admin = createAdminSupabase();

  const result = await handleSendSmsHook(
    { body, headers },
    {
      verify: (payload, hdrs) => webhook.verify(payload, hdrs),
      rateLimit: async (bucket, max, windowSeconds) => {
        if (!otpLimitsOn) return true;
        const { data, error } = await admin.rpc("check_rate_limit", {
          p_bucket: bucket,
          p_max: max,
          p_window: `${windowSeconds} seconds`,
        });
        if (error) throw new Error(`check_rate_limit failed: ${error.message}`);
        return data === true;
      },
      clearRateLimit: async (bucket) => {
        const { error } = await admin.rpc("clear_rate_limit", { p_bucket: bucket });
        if (error) throw new Error(`clear_rate_limit failed: ${error.message}`);
      },
      recordIssue: recordOtpIssue,
      getProvider: getSmsProvider,
    },
  );

  return NextResponse.json(result.body, { status: result.status });
}
