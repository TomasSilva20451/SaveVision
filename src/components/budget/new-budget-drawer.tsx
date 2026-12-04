"use client";

import { useId, useRef, useState } from "react";
import { upsertBudgetLineAction } from "@/lib/finance/budget-actions";
import {
  inputClassName,
  labelClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "@/components/ui/form-styles";
import { FormReturnTo } from "@/components/ui/form-return-to";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";
import { SideDrawer } from "@/components/ui/side-drawer";
import { FormPendingBridge, useFormSubmitLock } from "@/components/ui/use-form-submit-lock";
import { useMinWidthMd } from "@/components/ui/use-min-width-md";

export function NewBudgetDrawer({
  year,
  month,
  categories,
}: {
  year: number;
  month: number;
  categories: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const formId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isDesktop = useMinWidthMd();
  const close = () => setOpen(false);
  const { saving, armSubmit, resetArmed, onFormPendingChange, onFormSubmit } = useFormSubmitLock(open);

  const form = (
    <form
      id={formId}
      action={upsertBudgetLineAction}
      className={isDesktop ? "flex h-full min-h-0 flex-col" : "grid gap-4 px-5 pb-5"}
      onSubmit={onFormSubmit}
      onInvalid={resetArmed}
    >
      <FormReturnTo to="/orcamentos" />
      <div
        className={
          isDesktop
            ? "flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4"
            : "sticky top-0 z-10 -mx-5 border-b border-[var(--border)] bg-[var(--surface)] px-5 pb-3 pt-1"
        }
      >
        <div>
          <h2 id={titleId} className="text-lg font-semibold">Novo orçamento</h2>
          <p className="mt-1 text-sm text-slate-500">Define um limite mensal por categoria.</p>
        </div>
        {isDesktop ? <button type="button" className={secondaryButtonClassName} onClick={close}>Fechar</button> : null}
      </div>
      <div className={isDesktop ? "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5" : "grid gap-4"}>
        <input type="hidden" name="year" value={year} />
        <input type="hidden" name="month" value={month} />
        <label className={labelClassName}>
          Categoria
          <select name="categoryId" required className={inputClassName}>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className={labelClassName}>Limite (EUR)<input name="limitAmount" required inputMode="decimal" className={inputClassName} /></label>
      </div>
      <FormPendingBridge onPendingChange={onFormPendingChange} />
      {isDesktop ? <div className="flex justify-end gap-2 border-t border-[var(--border)] px-5 py-4"><button type="button" className={secondaryButtonClassName} onClick={close} disabled={saving}>Cancelar</button><PendingSubmitButton label="Guardar limite" saving={saving} onArmSubmit={armSubmit} onSubmitAborted={resetArmed} /></div> : null}
    </form>
  );

  return (
    <>
      <button ref={triggerRef} type="button" className={primaryButtonClassName} onClick={() => setOpen(true)}>
        + Novo orçamento
      </button>
      {isDesktop ? (
        <SideDrawer open={open} onClose={close} titleId={titleId} returnFocusRef={triggerRef}>{form}</SideDrawer>
      ) : (
        <BottomSheet open={open} onClose={close} titleId={titleId} returnFocusRef={triggerRef} footer={<PendingSubmitButton form={formId} label="Guardar limite" className="min-h-11 w-full justify-center" saving={saving} onArmSubmit={armSubmit} onSubmitAborted={resetArmed} />}>{form}</BottomSheet>
      )}
    </>
  );
}
