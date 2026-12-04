"use client";

import { useFormStatus } from "react-dom";
import { primaryButtonClassName } from "@/components/ui/form-styles";

type PendingSubmitButtonProps = {
  label: string;
  pendingLabel?: string;
  className?: string;
  form?: string;
  saving?: boolean;
  onArmSubmit?: () => void;
};

export function PendingSubmitButton({
  label,
  pendingLabel = "A guardar…",
  className,
  form,
  saving = false,
  onArmSubmit,
}: PendingSubmitButtonProps) {
  const { pending: inFormPending } = useFormStatus();
  const pending = saving || inFormPending;

  function armInteract() {
    if (pending) return;
    onArmSubmit?.();
  }

  return (
    <button
      type="submit"
      form={form}
      disabled={pending}
      aria-busy={pending}
      className={[primaryButtonClassName, pending ? "cursor-wait" : "", className].filter(Boolean).join(" ")}
      onPointerDown={(event) => {
        if (event.button === 0) armInteract();
      }}
    >
      {pending ? (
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