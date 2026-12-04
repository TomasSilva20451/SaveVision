"use client";

import { useCallback, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

export function FormPendingBridge({ onPendingChange }: { onPendingChange: (pending: boolean) => void }) {
  const { pending } = useFormStatus();
  useEffect(() => {
    onPendingChange(pending);
  }, [onPendingChange, pending]);
  return null;
}

/** Bloqueio imediato no pointerdown + estado do useFormStatus (útil com submit fora do form). */
export function useFormSubmitLock(open: boolean) {
  const [armed, setArmed] = useState(false);
  const [formPending, setFormPending] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setArmed(false);
      setFormPending(false);
    }
  }

  const onFormPendingChange = useCallback((pending: boolean) => {
    setFormPending(pending);
    if (!pending) setArmed(false);
  }, []);

  const saving = open && (armed || formPending);

  const armSubmit = useCallback(() => {
    setArmed(true);
  }, []);

  const resetArmed = useCallback(() => {
    setArmed(false);
  }, []);

  return { saving, armSubmit, resetArmed, onFormPendingChange, onFormSubmit: armSubmit };
}