import type { TotpOtpVisualStatus } from "@/components/auth/totp-otp-input";
import { isMfaTotpInvalidMessage } from "@/lib/auth/totp-messages";

export function deriveTotpVisualStatus(
  pending: boolean,
  mfaError: string | null,
  awaitingVerify: boolean,
): TotpOtpVisualStatus {
  if (pending) return "verifying";
  if (isMfaTotpInvalidMessage(mfaError)) return "error";
  if (mfaError) return "error";
  if (awaitingVerify) return "verifying";
  return "idle";
}
