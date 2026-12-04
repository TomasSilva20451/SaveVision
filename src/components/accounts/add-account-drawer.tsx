"use client";

import { useId, useRef, useState } from "react";
import { createAccountAction } from "@/lib/finance/actions";
import { inputClassName, labelClassName, primaryButtonClassName, secondaryButtonClassName } from "@/components/ui/form-styles";
import { FormReturnTo } from "@/components/ui/form-return-to";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";
import { SideDrawer } from "@/components/ui/side-drawer";
import { FormPendingBridge, useFormSubmitLock } from "@/components/ui/use-form-submit-lock";
import { useMinWidthMd } from "@/components/ui/use-min-width-md";

export function AddAccountDrawer() {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const formId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isDesktop = useMinWidthMd();
  const { saving, armSubmit, onFormPendingChange, onFormSubmit } = useFormSubmitLock(open);

  const close = () => setOpen(false);
  const form = (
    <form id={formId} action={createAccountAction} className={isDesktop ? "flex h-full min-h-0 flex-col" : "grid gap-4 px-5 pb-5"} onSubmit={onFormSubmit}>
      <FormReturnTo to="/contas" />
      <div className={isDesktop ? "flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4" : "sticky top-0 z-10 -mx-5 border-b border-[var(--border)] bg-[var(--surface)] px-5 pb-3 pt-1"}>
        <div>
          <h2 id={titleId} className="text-lg font-semibold">Nova conta</h2>
          <p className="mt-1 text-sm text-slate-500">O saldo inicial entra no livro do workspace.</p>
        </div>
        {isDesktop ? <button type="button" className={secondaryButtonClassName} onClick={close}>Fechar</button> : null}
      </div>
      <fieldset disabled={saving} className={isDesktop ? "flex flex-1 flex-col gap-4 overflow-y-auto border-0 p-0 px-5 py-5 disabled:opacity-100" : "grid gap-4 border-0 p-0 disabled:opacity-100"}>
        <label className={labelClassName}>Nome<input name="name" required className={inputClassName} autoFocus /></label>
        <label className={labelClassName}>Tipo<select name="type" className={inputClassName} defaultValue="CURRENT"><option value="CURRENT">Conta à ordem</option><option value="SAVINGS">Poupança</option><option value="CASH">Dinheiro</option><option value="INVESTMENT">Investimento</option><option value="OTHER">Outra</option></select></label>
        <label className={labelClassName}>Instituição<input name="institution" className={inputClassName} placeholder="Opcional" /></label>
        <label className={labelClassName}>Saldo inicial (EUR)<input name="openingBalance" defaultValue="0" required inputMode="decimal" className={inputClassName} /></label>
      </fieldset>
      <FormPendingBridge onPendingChange={onFormPendingChange} />
      {isDesktop ? <div className="flex justify-end gap-2 border-t border-[var(--border)] px-5 py-4"><button type="button" className={secondaryButtonClassName} onClick={close} disabled={saving}>Cancelar</button><PendingSubmitButton label="Criar conta" saving={saving} onArmSubmit={armSubmit} /></div> : null}
    </form>
  );

  return (
    <>
      <button ref={triggerRef} type="button" className={primaryButtonClassName} onClick={() => setOpen(true)}>
        + Adicionar conta
      </button>
      {isDesktop ? <SideDrawer open={open} onClose={close} titleId={titleId} returnFocusRef={triggerRef}>{form}</SideDrawer> : <BottomSheet open={open} onClose={close} titleId={titleId} returnFocusRef={triggerRef} footer={<PendingSubmitButton form={formId} label="Criar conta" className="min-h-11 w-full justify-center" saving={saving} onArmSubmit={armSubmit} />}>{form}</BottomSheet>}
    </>
  );
}
