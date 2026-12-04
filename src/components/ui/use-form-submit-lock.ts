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
  const onFormPendingChange = useCallback((pending: boolean) => setFormPending(pending), []);
  const saving = armed || formPending;

  useEffect(() => {
    if (!open) {
      setArmed(false);
      setFormPending(false);
    }
  }, [open]);

  useEffect(() => {
    if (!formPending) setArmed(false);
  }, [formPending]);

  const armSubmit = useCallback(() => {
    setArmed(true);
  }, []);

  return { saving, armSubmit, onFormPendingChange, onFormSubmit: armSubmit };
}