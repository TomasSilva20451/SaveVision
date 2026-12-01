"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type TouchEvent,
} from "react";

const DIGITS = 6;

export type TotpOtpVisualStatus = "idle" | "verifying" | "success" | "error";

type TotpOtpInputProps = {
  name?: string;
  id?: string;
  disabled?: boolean;
  invalid?: boolean;
  status?: TotpOtpVisualStatus;
  onValueChange?: (value: string) => void;
  /** Chamado no mesmo evento em que o sexto dígito fica completo (sem depender de useEffect). */
  onComplete?: (digits: string) => void;
};

export function TotpOtpInput({
  name = "totp",
  id,
  disabled,
  invalid,
  status = "idle",
  onValueChange,
  onComplete,
}: TotpOtpInputProps) {
  const reactId = useId();
  const inputId = id ?? `totp-${reactId}`;
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const shakeKey = invalid || status === "error" ? "error" : "idle";

  const cells = useMemo(() => Array.from({ length: DIGITS }, (_, index) => value[index] ?? ""), [value]);

  const completeRef = useRef(onComplete);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  const sync = useCallback(
    (next: string) => {
      const digits = next.replace(/\D/g, "").slice(0, DIGITS);
      setValue(digits);
      onValueChange?.(digits);
      if (digits.length === DIGITS) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => completeRef.current?.(digits));
        });
      }
    },
    [onValueChange],
  );

  useEffect(() => {
    if (disabled) return;
    const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
    return () => window.clearTimeout(t);
  }, [disabled, shakeKey]);

  useEffect(() => {
    if (!invalid || status === "verifying") return;
    const t = window.setTimeout(() => {
      setValue("");
      onValueChange?.("");
    }, 480);
    return () => window.clearTimeout(t);
  }, [invalid, onValueChange, status]);

  const focusInput = useCallback(() => {
    if (disabled) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [disabled]);

  function onRootTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (disabled) return;
    event.stopPropagation();
    focusInput();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && value.length > 0 && inputRef.current?.selectionStart === 0) {
      event.preventDefault();
      sync(value.slice(0, -1));
    }
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text/plain") || event.clipboardData.getData("text");
    const digits = text.replace(/\D/g, "");
    if (digits.length === 0) {
      return;
    }
    event.preventDefault();
    sync(text);
  }

  const activeIndex = value.length >= DIGITS ? -1 : value.length;

  const rootClass = [
    "login-totp-root",
    status === "verifying" ? "login-totp-root--verifying" : "",
    status === "success" ? "login-totp-root--success" : "",
    status === "error" || invalid ? "login-totp-root--error" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={rootClass}
      data-shake={shakeKey === "error" ? "1" : undefined}
      role="group"
      aria-labelledby={`${inputId}-label`}
      onTouchStart={onRootTouchStart}
      onClick={focusInput}
    >
      <label id={`${inputId}-label`} htmlFor={inputId} className="sr-only">
        Código de autenticação de seis dígitos
      </label>
      <div className="login-totp-cells" role="presentation" aria-hidden="true">
        {cells.map((char, index) => (
          <span
            key={index}
            data-active={activeIndex >= 0 && index === activeIndex && !disabled ? "true" : undefined}
            data-filled={char ? "true" : undefined}
            className="login-totp-cell"
          >
            {char || "\u00a0"}
          </span>
        ))}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type="text"
        inputMode="numeric"
        maxLength={DIGITS}
        autoComplete="one-time-code"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        pattern="[0-9]*"
        disabled={disabled}
        value={value}
        onChange={(event) => sync(event.target.value)}
        onInput={(event) => sync(event.currentTarget.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${inputId}-error` : undefined}
        className="login-totp-accessible-input"
        data-testid="login-totp-input"
      />
    </div>
  );
}
