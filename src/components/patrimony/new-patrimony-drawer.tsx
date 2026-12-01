"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { SideDrawer } from "@/components/ui/side-drawer";
import { useMinWidthMd } from "@/components/ui/use-min-width-md";
import { inputClassName, labelClassName, primaryButtonClassName, secondaryButtonClassName } from "@/components/ui/form-styles";
import { captureNetWorthSnapshotAction, createLiabilityAction } from "@/lib/finance/patrimony-actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className={primaryButtonClassName} disabled={pending}>{pending ? "A guardar…" : label}</button>;
}

export function NewPatrimonyDrawer() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"menu" | "liability">("menu");
  const titleId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isDesktop = useMinWidthMd();
  const close = () => { setOpen(false); setView("menu"); };

  const body = <>
    <div className={isDesktop ? "flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4" : "sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] px-5 pb-3 pt-1"}>
      <div><h2 id={titleId} className="text-lg font-semibold">Novo ativo ou passivo</h2><p className="mt-1 text-sm text-slate-500">Usa apenas operações suportadas pelo modelo patrimonial.</p></div>
      {isDesktop ? <button className={secondaryButtonClassName} onClick={close}>Fechar</button> : null}
    </div>
    <div className={isDesktop ? "min-h-0 flex-1 overflow-y-auto p-5" : "p-5 pt-4"}>
      {view === "menu" ? <div className="grid gap-3">
        <Link href="/investimentos" className="rounded-xl border border-[var(--border)] p-4 hover:bg-slate-50"><strong className="block">Adicionar investimento</strong><span className="mt-1 block text-sm text-slate-500">Registar uma posição manual na área de investimentos.</span></Link>
        <button type="button" className="rounded-xl border border-[var(--border)] p-4 text-left hover:bg-slate-50" onClick={() => setView("liability")}><strong className="block">Adicionar passivo</strong><span className="mt-1 block text-sm text-slate-500">Registar crédito, empréstimo ou outra responsabilidade.</span></button>
        <form action={captureNetWorthSnapshotAction} className="rounded-xl border border-[var(--border)] p-4"><strong className="block">Capturar snapshot</strong><span className="mt-1 block text-sm text-slate-500">Guarda os totais patrimoniais atuais sem alterar saldos.</span><div className="mt-3"><Submit label="Registar snapshot hoje" /></div></form>
      </div> : <form action={createLiabilityAction} className="grid gap-4">
        <button type="button" className={`${secondaryButtonClassName} w-fit`} onClick={() => setView("menu")}>← Voltar</button>
        <label className={labelClassName}>Título<input name="title" required className={inputClassName} /></label>
        <label className={labelClassName}>Tipo<select name="type" className={inputClassName}><option value="PERSONAL_LOAN">Crédito pessoal</option><option value="AUTO_LOAN">Crédito automóvel</option><option value="MORTGAGE">Crédito habitação</option><option value="FAMILY_LOAN">Empréstimo familiar</option><option value="OTHER">Outro</option></select></label>
        <label className={labelClassName}>Capital em dívida (EUR)<input name="outstandingBalance" inputMode="decimal" required className={inputClassName} /></label>
        <label className={labelClassName}>Prestação mensal (opcional)<input name="monthlyPayment" inputMode="decimal" className={inputClassName} /></label>
        <label className={labelClassName}>Dia de vencimento (1–31)<input name="paymentDueDayOfMonth" type="number" min="1" max="31" className={inputClassName} data-testid="liability-due-day-create" /></label>
        <p className="text-xs text-slate-500">Sem dia definido, a prestação não entra nas previsões salvo quando existe uma recorrência associada.</p>
        <label className={labelClassName}>Taxa manual % (opcional)<input name="manualRatePercent" inputMode="decimal" className={inputClassName} /></label>
        <label className={labelClassName}>Notas<textarea name="notes" rows={3} className={inputClassName} /></label>
        <div className="flex justify-end"><Submit label="Criar responsabilidade" /></div>
      </form>}
    </div>
  </>;

  return <>
    <button ref={triggerRef} className={primaryButtonClassName} onClick={() => setOpen(true)}>+ Novo ativo ou passivo</button>
    {isDesktop ? <SideDrawer open={open} onClose={close} titleId={titleId} returnFocusRef={triggerRef}>{body}</SideDrawer> : <BottomSheet open={open} onClose={close} titleId={titleId} returnFocusRef={triggerRef} tall>{body}</BottomSheet>}
  </>;
}
