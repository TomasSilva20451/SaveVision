"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { primaryButtonClassName } from "@/components/ui/form-styles";

type PendingSubmitButtonProps = {
  label: string;
  pendingLabel?: string;
  className?: string;
  form?: string;
  saving?: boolean;
  onArmSubmit?: () => void;
  onSubmitAborted?: () => void;
};

export function PendingSubmitButton({
  label,
  pendingLabel = "A guardar…",
  className,
  form,
  saving = false,
  onArmSubmit,
  onSubmitAborted,
}: PendingSubmitButtonProps) {
  const { pending: inFormPending } = useFormStatus();
  const showPending = saving || inFormPending;
  const guardRef = useRef(false);

  useEffect(() => {
    if (!showPending) guardRef.current = false;
  }, [showPending]);

  return (
    <button
      type="submit"
      form={form}
      disabled={inFormPending}
      aria-busy={showPending}
      className={[primaryButtonClassName, showPending ? "cursor-wait opacity-90" : "", className]
        .filter(Boolean)
        .join(" ")}
      onClick={(event) => {
        if (guardRef.current || inFormPending) {
          event.preventDefault();
          return;
        }
        guardRef.current = true;
        onArmSubmit?.();
        const formEl =
          event.currentTarget.form ??
          (form ? document.getElementById(form) : null);
        if (formEl instanceof HTMLFormElement && !formEl.reportValidity()) {
          guardRef.current = false;
          onSubmitAborted?.();
          event.preventDefault();
        }
      }}
    >
      {showPending ? (
        <span className="inline-flex items-center justify-center gap-2">
          <span
            className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-white/35 border-t-white"
            aria-hidden
          />
          {pendingLabel}
        </span>
      ) : (
        label
      )}
    </button>
  );
}