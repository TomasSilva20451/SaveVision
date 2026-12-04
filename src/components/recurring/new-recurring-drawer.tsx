"use client";

import { useId, useRef, useState } from "react";
import { createRecurringExpenseAction } from "@/lib/finance/recurring-expense-actions";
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
import {
  paymentAccountLabel,
  preferredPaymentAccountId,
  sortPaymentAccounts,
} from "@/lib/finance/payment-account";

const FREQUENCY_LABEL: Record<string, string> = {
  WEEKLY: "Semanal",
  BIWEEKLY: "Quinzenal",
  MONTHLY: "Mensal",
  QUARTERLY: "Trimestral",
  SEMIANNUAL: "Semestral",
  YEARLY: "Anual",
};

export function NewRecurringDrawer({
  todayIso,
  categories,
  accounts,
  liabilities,
}: {
  todayIso: string;
  categories: { id: string; name: string }[];
  accounts: { id: string; name: string; type: string }[];
  liabilities: { id: string; title: string }[];
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const formId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isDesktop = useMinWidthMd();
  const close = () => setOpen(false);
  const { saving, armSubmit, resetArmed, onFormPendingChange, onFormSubmit } = useFormSubmitLock(open);
  const paymentAccounts = sortPaymentAccounts(accounts);
  const preferredAccountId = preferredPaymentAccountId(paymentAccounts);

  const drawerForm = (
    <form
      id={formId}
      action={createRecurringExpenseAction}
      className={isDesktop ? "flex h-full min-h-0 flex-col" : "grid gap-4 px-5 pb-5"}
      onSubmit={onFormSubmit}
      onInvalid={resetArmed}
    >
      <FormReturnTo to="/despesas-recorrentes" />
      <div className={isDesktop ? "flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4" : "sticky top-0 z-10 -mx-5 border-b border-[var(--border)] bg-[var(--surface)] px-5 pb-3 pt-1"}>
        <div>
          <h2 id={titleId} className="text-lg font-semibold">Nova despesa recorrente</h2>
          <p className="mt-1 text-sm text-slate-500">O valor contratual gera ocorrências previstas. Não altera o saldo até confirmares o pagamento.</p>
        </div>
        {isDesktop ? <button type="button" className={secondaryButtonClassName} onClick={close}>Fechar</button> : null}
      </div>
      <div className={isDesktop ? "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5" : "grid gap-4"}>
        <label className={labelClassName}>Nome<input name="name" required className={inputClassName} placeholder="Internet" /></label>
        <label className={labelClassName}>Categoria<select name="categoryId" required className={inputClassName}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className={labelClassName}>Valor previsto (EUR)<input name="expectedAmount" required inputMode="decimal" className={inputClassName} /></label>
        <label className={labelClassName}>Periodicidade<select name="frequency" required className={inputClassName} defaultValue="MONTHLY">{Object.entries(FREQUENCY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className={labelClassName}>Início do contrato<input name="startDate" type="date" required defaultValue={todayIso} className={inputClassName} /><span className="mt-1 block text-xs font-normal text-slate-500">Quando a despesa passou a existir. Se for uma data antiga, usa a opção abaixo para não reabrir meses já debitados.</span></label>
        <label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" name="priorMonthsSettled" value="1" defaultChecked className="mt-1" /><span>Meses anteriores já foram debitados<span className="mt-1 block text-xs font-normal text-slate-500">Débito direto no cartão: o histórico fica pago e o saldo não muda. Só o próximo vencimento (por exemplo novembro) fica por pagar.</span></span></label>
        <label className={labelClassName}>Fim (opcional)<input name="endDate" type="date" className={inputClassName} /><span className="mt-1 block text-xs font-normal text-slate-500">Deixa vazio se a recorrência não tiver data de fim. Só limita vencimentos futuros, não altera pagamentos já confirmados.</span></label>
        <label className={labelClassName}>Dia do mês (mensal e superiores)<input name="dueDayOfMonth" type="number" min={1} max={31} placeholder="ex.: 5" className={inputClassName} /><span className="mt-1 block text-xs font-normal text-slate-500">Opcional. Se vazio, usa o dia da data de início. Ex.: 5 = vence todo dia 5; em fevereiro usa o último dia do mês se necessário.</span></label>
        <label className={labelClassName}>Conta do débito<select name="accountId" className={inputClassName} defaultValue={preferredAccountId}><option value="">—</option>{paymentAccounts.map((account) => <option key={account.id} value={account.id}>{paymentAccountLabel(account)}</option>)}</select><span className="mt-1 block text-xs font-normal text-slate-500">Cartão ou conta à ordem de onde sai o débito direto. Confirmar o próximo mês usa esta conta; meses já pagos não voltam a sair.</span></label>
        <label className={labelClassName}>Associar a empréstimo/passivo (opcional)<select name="linkedLiabilityId" className={inputClassName} data-testid="recurring-liability-link-create"><option value="">— Nenhum —</option>{liabilities.map((liability) => <option key={liability.id} value={liability.id}>{liability.title}</option>)}</select></label>
      </div>
      <FormPendingBridge onPendingChange={onFormPendingChange} />
      {isDesktop ? <div className="flex justify-end gap-2 border-t border-[var(--border)] px-5 py-4"><button type="button" className={secondaryButtonClassName} onClick={close} disabled={saving}>Cancelar</button><PendingSubmitButton label="Criar recorrência" saving={saving} onArmSubmit={armSubmit} onSubmitAborted={resetArmed} /></div> : null}
    </form>
  );

  return (
    <>
      <button ref={triggerRef} type="button" className={primaryButtonClassName} onClick={() => setOpen(true)}>
        + Nova despesa recorrente
      </button>
      {isDesktop ? (
        <SideDrawer open={open} onClose={close} titleId={titleId} returnFocusRef={triggerRef}>
          {drawerForm}
        </SideDrawer>
      ) : (
        <BottomSheet
          open={open}
          onClose={close}
          titleId={titleId}
          returnFocusRef={triggerRef}
          tall
          footer={<PendingSubmitButton form={formId} label="Criar recorrência" className="min-h-11 w-full justify-center" saving={saving} onArmSubmit={armSubmit} onSubmitAborted={resetArmed} />}
        >
          {drawerForm}
        </BottomSheet>
      )}
    </>
  );
}
