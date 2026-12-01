import { describe, expect, it } from "vitest";
import { deriveTotpVisualStatus } from "@/lib/auth/totp-visual-status";
import { MFA_TOTP_INVALID_MESSAGE } from "@/lib/auth/totp-messages";

describe("deriveTotpVisualStatus", () => {
  it("mostra verifying quando pending", () => {
    expect(deriveTotpVisualStatus(true, null, false)).toBe("verifying");
  });

  it("mostra verifying entre envio e resposta do servidor", () => {
    expect(deriveTotpVisualStatus(false, null, true)).toBe("verifying");
  });

  it("mostra error para código inválido", () => {
    expect(deriveTotpVisualStatus(false, MFA_TOTP_INVALID_MESSAGE, false)).toBe("error");
  });

  it("não mostra success só por ter seis dígitos", () => {
    expect(deriveTotpVisualStatus(false, null, false)).toBe("idle");
  });

  it("prioriza erro sobre awaitingVerify", () => {
    expect(deriveTotpVisualStatus(false, MFA_TOTP_INVALID_MESSAGE, true)).toBe("error");
  });
});
