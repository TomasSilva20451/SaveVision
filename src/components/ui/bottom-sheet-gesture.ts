export const SHEET_DISMISS_DISTANCE_PX = 88;
export const SHEET_DISMISS_VELOCITY_PX_PER_MS = 0.7;
export const SHEET_DISMISS_VELOCITY_MIN_DISTANCE_PX = 28;
export const SHEET_SETTLE_MS = 280;

export type SheetGesturePhase = "undecided" | "dismiss" | "scroll" | "ignore";

const LOCK_PX = 8;

export function isSheetFormControl(target: EventTarget | null) {
  if (!target || typeof target !== "object" || !("closest" in target)) return false;
  const closest = (target as { closest?: (selector: string) => unknown }).closest;
  return typeof closest === "function" && Boolean(closest.call(target, "input, textarea, select, button, a, label"));
}

export function nextSheetGesturePhase(input: {
  phase: SheetGesturePhase;
  fromHandle: boolean;
  formControl: boolean;
  scrollTop: number;
  deltaY: number;
  deltaX: number;
}): SheetGesturePhase {
  if (input.phase !== "undecided") return input.phase;
  if (input.formControl && !input.fromHandle) return "ignore";
  if (input.fromHandle) {
    if (input.deltaY > 4) return "dismiss";
    return "undecided";
  }
  if (input.deltaY <= -LOCK_PX) return "scroll";
  if (Math.abs(input.deltaX) > LOCK_PX && Math.abs(input.deltaX) > Math.abs(input.deltaY)) return "scroll";
  if (input.deltaY > LOCK_PX && input.scrollTop > 0) return "scroll";
  if (input.deltaY > LOCK_PX && input.scrollTop <= 0) return "dismiss";
  return "undecided";
}

/** Deslocamento descendente com resistência depois de 220 px. Nunca sobe o painel. */
export function sheetDragOffset(deltaY: number) {
  if (deltaY <= 0) return 0;
  const linearUntil = 220;
  if (deltaY <= linearUntil) return deltaY;
  return linearUntil + (deltaY - linearUntil) * 0.32;
}

export function shouldDismissSheet(offsetPx: number, elapsedMs: number) {
  if (offsetPx >= SHEET_DISMISS_DISTANCE_PX) return true;
  if (elapsedMs <= 0 || offsetPx < SHEET_DISMISS_VELOCITY_MIN_DISTANCE_PX) return false;
  return offsetPx / elapsedMs >= SHEET_DISMISS_VELOCITY_PX_PER_MS;
}

export function sheetSettleMs(reducedMotion: boolean) {
  return reducedMotion ? 0 : SHEET_SETTLE_MS;
}
