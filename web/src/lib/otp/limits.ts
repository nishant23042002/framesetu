import { isDevLike } from "@/config/env";

/**
 * Sign-in code limits (codes an hour, wrong tries) protect the real site. In development and staging they
 * are off, so nobody is ever told "too many codes" while building. The automated tests turn them back on
 * (OTP_LIMITS=on) because they test the limits themselves.
 */
export const otpLimitsOn = !isDevLike || process.env.OTP_LIMITS === "on";
