"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import {
  nextSheetGesturePhase,
  sheetDragOffset,
  sheetSettleMs,
  shouldDismissSheet,
  type SheetGesturePhase,
} from "@/components/ui/bottom-sheet-gesture";

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  titleId: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
  tall?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

type Tracking = {
  pointerId: number;
  fromHandle: boolean;
  startY: number;
  startTime: number;
  scrollTop: number;
  phase: SheetGesturePhase;
};

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Altura do painel = viewport visível (Safari / teclado), sem duplicar safe-area. */
function fitSheetToVisibleViewport(dialog: HTMLDialogElement, tall: boolean) {
  const viewport = window.visualViewport;
  const visibleHeight = viewport?.height ?? window.innerHeight;
  const offsetTop = viewport?.offsetTop ?? 0;
  const layoutHeight = window.innerHeight;
  const obscuredBottom = viewport ? Math.max(0, layoutHeight - visibleHeight - offsetTop) : 0;
  const chrome = tall ? 6 : 10;
  const height = Math.max(220, Math.floor(visibleHeight - chrome));
  dialog.style.top = "auto";
  dialog.style.bottom = `${Math.floor(obscuredBottom)}px`;
  dialog.style.height = `${height}px`;
  dialog.style.maxHeight = `${height}px`;
}

function clearPanelMotion(panel: HTMLElement) {
  panel.style.transition = "none";
  panel.style.transform = "translate3d(0, 0, 0)";
  delete panel.dataset.sheetMotion;
}

export function BottomSheet({
  open,
  onClose,
  titleId,
  returnFocusRef,
  tall = false,
  footer,
  children,
}: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const grabRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const closeRef = useRef<() => void>(() => {});

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (!dialog || !panel) return;
    if (open) {
      clearPanelMotion(panel);
      if (!dialog.open) dialog.showModal();
      fitSheetToVisibleViewport(dialog, tall);
      return;
    }
    if (dialog.open) dialog.close();
  }, [open, tall]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    const scroller = scrollerRef.current;
    const grab = grabRef.current;
    if (!dialog || !panel || !scroller || !grab) return;

    let tracking: Tracking | null = null;
    let settleTimer = 0;
    let fitFrame = 0;
    let closing = false;

    const finishClose = () => {
      window.clearTimeout(settleTimer);
      clearPanelMotion(panel);
      onCloseRef.current();
    };

    const animateTo = (y: number, after?: () => void) => {
      const duration = sheetSettleMs(reducedMotion());
      panel.dataset.sheetMotion = duration === 0 ? "instant" : "settle";
      panel.style.transition = duration === 0 ? "none" : `transform ${duration}ms cubic-bezier(0.32, 0.72, 0, 1)`;
      panel.style.transform = `translate3d(0, ${y}px, 0)`;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => after?.(), duration);
    };

    const animateClose = () => {
      if (closing) return;
      closing = true;
      tracking = null;
      const distance = panel.getBoundingClientRect().height + 48;
      animateTo(distance, finishClose);
    };
    closeRef.current = animateClose;

    const settleBack = () => {
      closing = false;
      animateTo(0);
    };

    const dragMove = (id: number, y: number, prevent: () => void) => {
      if (!tracking || tracking.pointerId !== id || closing) return;
      const deltaY = y - tracking.startY;
      const phase = nextSheetGesturePhase({
        phase: tracking.phase,
        fromHandle: true,
        formControl: false,
        scrollTop: tracking.scrollTop,
        deltaY,
        deltaX: 0,
      });
      tracking.phase = phase;
      if (phase !== "dismiss") return;
      prevent();
      const offset = sheetDragOffset(deltaY);
      panel.style.transition = "none";
      panel.style.transform = `translate3d(0, ${offset}px, 0)`;
      panel.dataset.sheetMotion = "drag";
    };

    const dragEnd = (id: number, y: number) => {
      if (!tracking || tracking.pointerId !== id) return;
      const current = tracking;
      tracking = null;
      if (current.phase !== "dismiss") {
        closing = false;
        return;
      }
      const offset = sheetDragOffset(y - current.startY);
      const elapsed = performance.now() - current.startTime;
      if (shouldDismissSheet(offset, elapsed)) animateClose();
      else settleBack();
    };

    const onGrabTouchStart = (event: TouchEvent) => {
      if (closing || event.touches.length !== 1) return;
      const touch = event.touches[0];
      tracking = {
        pointerId: touch.identifier,
        fromHandle: true,
        startY: touch.clientY,
        startTime: performance.now(),
        scrollTop: scroller.scrollTop,
        phase: "dismiss",
      };
    };
    const onGrabTouchMove = (event: TouchEvent) => {
      if (!tracking) return;
      const touch = [...event.touches].find((item) => item.identifier === tracking?.pointerId);
      if (!touch) return;
      dragMove(touch.identifier, touch.clientY, () => event.preventDefault());
    };
    const onGrabTouchEnd = (event: TouchEvent) => {
      const touch = [...event.changedTouches].find((item) => item.identifier === tracking?.pointerId);
      if (!touch) return;
      dragEnd(touch.identifier, touch.clientY);
    };

    const onGrabPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      tracking = {
        pointerId: event.pointerId,
        fromHandle: true,
        startY: event.clientY,
        startTime: performance.now(),
        scrollTop: scroller.scrollTop,
        phase: "dismiss",
      };
      grab.setPointerCapture(event.pointerId);
    };
    const onGrabPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      dragMove(event.pointerId, event.clientY, () => event.preventDefault());
    };
    const onGrabPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      dragEnd(event.pointerId, event.clientY);
    };

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.closest("input, textarea, select")) return;
      window.setTimeout(() => {
        target.scrollIntoView({ block: "nearest", inline: "nearest" });
      }, 320);
    };

    const scheduleFit = () => {
      if (fitFrame || closing || tracking) return;
      fitFrame = window.requestAnimationFrame(() => {
        fitFrame = 0;
        fitSheetToVisibleViewport(dialog, tall);
      });
    };

    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", scheduleFit);
    viewport?.addEventListener("scroll", scheduleFit);
    grab.addEventListener("touchstart", onGrabTouchStart, { passive: true });
    grab.addEventListener("touchmove", onGrabTouchMove, { passive: false });
    grab.addEventListener("touchend", onGrabTouchEnd);
    grab.addEventListener("touchcancel", onGrabTouchEnd);
    grab.addEventListener("pointerdown", onGrabPointerDown);
    grab.addEventListener("pointermove", onGrabPointerMove);
    grab.addEventListener("pointerup", onGrabPointerUp);
    grab.addEventListener("pointercancel", onGrabPointerUp);
    scroller.addEventListener("focusin", onFocusIn);

    return () => {
      closeRef.current = () => {};
      window.cancelAnimationFrame(fitFrame);
      window.clearTimeout(settleTimer);
      viewport?.removeEventListener("resize", scheduleFit);
      viewport?.removeEventListener("scroll", scheduleFit);
      grab.removeEventListener("touchstart", onGrabTouchStart);
      grab.removeEventListener("touchmove", onGrabTouchMove);
      grab.removeEventListener("touchend", onGrabTouchEnd);
      grab.removeEventListener("touchcancel", onGrabTouchEnd);
      grab.removeEventListener("pointerdown", onGrabPointerDown);
      grab.removeEventListener("pointermove", onGrabPointerMove);
      grab.removeEventListener("pointerup", onGrabPointerUp);
      grab.removeEventListener("pointercancel", onGrabPointerUp);
      scroller.removeEventListener("focusin", onFocusIn);
    };
  }, [open, tall]);

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      className={tall ? "bottom-sheet bottom-sheet-tall" : "bottom-sheet"}
      data-testid="bottom-sheet"
      aria-modal="true"
      aria-labelledby={titleId}
      onClose={() => {
        onCloseRef.current();
        returnFocusRef?.current?.focus();
      }}
      onCancel={(event) => {
        event.preventDefault();
        closeRef.current();
      }}
    >
      <div ref={panelRef} className="bottom-sheet-panel" data-testid="bottom-sheet-panel">
        <div
          ref={grabRef}
          className="bottom-sheet-grab relative flex h-12 shrink-0 items-center justify-center"
          role="presentation"
        >
          <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden />
          <span className="sr-only">Desliza para baixo para fechar</span>
        </div>
        <div ref={scrollerRef} className="bottom-sheet-body" data-testid="bottom-sheet-scroller">
          {children}
        </div>
        {footer ? (
          <div className="bottom-sheet-footer" data-testid="bottom-sheet-footer">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}