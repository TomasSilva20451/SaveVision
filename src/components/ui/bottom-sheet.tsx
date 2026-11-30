"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import {
  isSheetFormControl,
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
  children: ReactNode;
};

type Tracking = {
  pointerId: number;
  fromHandle: boolean;
  startY: number;
  startX: number;
  startTime: number;
  scrollTop: number;
  phase: SheetGesturePhase;
  captured: boolean;
};

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function fitSheetToVisibleViewport(dialog: HTMLDialogElement, panel: HTMLElement, tall: boolean) {
  const viewport = window.visualViewport;
  const visibleHeight = viewport?.height ?? window.innerHeight;
  const offsetTop = viewport?.offsetTop ?? 0;
  const obscuredBottom = viewport ? Math.max(0, window.innerHeight - visibleHeight - offsetTop) : 0;
  const chrome = tall ? 8 : 20;
  const height = Math.max(240, Math.round(visibleHeight - chrome));
  dialog.style.bottom = `${Math.round(obscuredBottom)}px`;
  dialog.style.height = `${height}px`;
  dialog.style.maxHeight = `${height}px`;
  panel.style.height = `${height}px`;
}

function clearPanelMotion(panel: HTMLElement) {
  panel.style.transition = "none";
  panel.style.transform = "translate3d(0, 0, 0)";
  delete panel.dataset.sheetMotion;
}

export function BottomSheet({ open, onClose, titleId, returnFocusRef, tall = false, children }: BottomSheetProps) {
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
      return;
    }
    if (dialog.open) dialog.close();
  }, [open]);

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
    let raf = 0;
    let pendingY = 0;
    let settleTimer = 0;
    let fitFrame = 0;
    let dragging = false;
    let closing = false;

    const writeOffset = (y: number) => {
      pendingY = y;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        panel.style.transition = "none";
        panel.style.transform = `translate3d(0, ${pendingY}px, 0)`;
        panel.dataset.sheetMotion = "drag";
      });
    };

    const finishClose = () => {
      window.clearTimeout(settleTimer);
      clearPanelMotion(panel);
      onCloseRef.current();
    };

    const animateTo = (y: number, after?: () => void) => {
      const duration = sheetSettleMs(reducedMotion());
      panel.dataset.sheetMotion = duration === 0 ? "instant" : "settle";
      if (duration === 0) {
        panel.style.transition = "none";
      } else {
        panel.style.transition = `transform ${duration}ms cubic-bezier(0.32, 0.72, 0, 1)`;
      }
      panel.style.transform = `translate3d(0, ${y}px, 0)`;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => after?.(), duration);
    };

    const releaseCapture = () => {
      if (!tracking?.captured) return;
      const id = tracking.pointerId;
      for (const element of [grab, scroller]) {
        try {
          if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
        } catch {
          // já libertado
        }
      }
      tracking.captured = false;
    };

    const animateClose = () => {
      if (closing) return;
      closing = true;
      dragging = false;
      releaseCapture();
      tracking = null;
      const distance = panel.getBoundingClientRect().height + 48;
      animateTo(distance, finishClose);
    };
    closeRef.current = animateClose;

    const settleBack = () => {
      dragging = false;
      releaseCapture();
      animateTo(0);
    };

    const begin = (fromHandle: boolean, id: number, x: number, y: number, target: EventTarget | null) => {
      if (closing) return;
      if (!fromHandle) {
        if (isSheetFormControl(target) || scroller.scrollTop > 0) return;
      }
      tracking = {
        pointerId: id,
        fromHandle,
        startX: x,
        startY: y,
        startTime: performance.now(),
        scrollTop: scroller.scrollTop,
        phase: fromHandle ? "dismiss" : "undecided",
        captured: false,
      };
    };

    const move = (id: number, x: number, y: number, event: PointerEvent) => {
      if (!tracking || tracking.pointerId !== id || closing) return;
      const deltaY = y - tracking.startY;
      const deltaX = x - tracking.startX;
      const liveScrollTop = scroller.scrollTop;
      const phase = nextSheetGesturePhase({
        phase: tracking.phase,
        fromHandle: tracking.fromHandle,
        formControl: false,
        scrollTop: tracking.fromHandle ? tracking.scrollTop : liveScrollTop,
        deltaY,
        deltaX,
      });
      tracking.phase = phase;
      if (phase !== "dismiss") return;
      if (!tracking.captured) {
        const captureTarget = tracking.fromHandle ? grab : scroller;
        captureTarget.setPointerCapture(id);
        tracking.captured = true;
      }
      event.preventDefault();
      dragging = true;
      if (liveScrollTop <= 0) scroller.scrollTop = 0;
      writeOffset(sheetDragOffset(deltaY));
    };

    const end = (id: number, y: number) => {
      if (!tracking || tracking.pointerId !== id) return;
      const current = tracking;
      tracking = null;
      releaseCapture();
      if (current.phase !== "dismiss") {
        dragging = false;
        return;
      }
      const offset = sheetDragOffset(y - current.startY);
      const elapsed = performance.now() - current.startTime;
      if (shouldDismissSheet(offset, elapsed)) animateClose();
      else settleBack();
    };

    const onGrabPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      begin(true, event.pointerId, event.clientX, event.clientY, event.target);
      if (!tracking) return;
      grab.setPointerCapture(event.pointerId);
      tracking.captured = true;
    };
    const onContentPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      begin(false, event.pointerId, event.clientX, event.clientY, event.target);
    };
    const onPointerMove = (event: PointerEvent) => move(event.pointerId, event.clientX, event.clientY, event);
    const onPointerUp = (event: PointerEvent) => end(event.pointerId, event.clientY);

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.closest("input, textarea, select")) return;
      window.setTimeout(() => {
        target.scrollIntoView({ block: "center", inline: "nearest" });
      }, 280);
    };

    const scheduleFit = () => {
      if (fitFrame) return;
      fitFrame = window.requestAnimationFrame(() => {
        fitFrame = 0;
        if (dragging || closing) return;
        fitSheetToVisibleViewport(dialog, panel, tall);
      });
    };

    scheduleFit();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", scheduleFit);
    viewport?.addEventListener("scroll", scheduleFit);
    grab.addEventListener("pointerdown", onGrabPointerDown);
    scroller.addEventListener("pointerdown", onContentPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    scroller.addEventListener("focusin", onFocusIn);

    return () => {
      closeRef.current = () => {};
      window.cancelAnimationFrame(raf);
      window.cancelAnimationFrame(fitFrame);
      window.clearTimeout(settleTimer);
      releaseCapture();
      viewport?.removeEventListener("resize", scheduleFit);
      viewport?.removeEventListener("scroll", scheduleFit);
      grab.removeEventListener("pointerdown", onGrabPointerDown);
      scroller.removeEventListener("pointerdown", onContentPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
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
      </div>
    </dialog>
  );
}