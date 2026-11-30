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
};

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function fitSheetToVisibleViewport(dialog: HTMLDialogElement, tall: boolean) {
  const viewport = window.visualViewport;
  const visibleHeight = viewport?.height ?? window.innerHeight;
  const offsetTop = viewport?.offsetTop ?? 0;
  const obscuredBottom = viewport ? Math.max(0, window.innerHeight - visibleHeight - offsetTop) : 0;
  const chrome = tall ? 8 : 20;
  const height = Math.max(240, Math.round(visibleHeight - chrome));
  dialog.style.bottom = `${Math.round(obscuredBottom)}px`;
  dialog.style.height = `${height}px`;
  dialog.style.maxHeight = `${height}px`;
}

export function BottomSheet({ open, onClose, titleId, returnFocusRef, tall = false, children }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const grabRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const closeRef = useRef<() => void>(() => {});

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      dialog.style.setProperty("--sheet-translate-y", "0px");
      delete dialog.dataset.sheetMotion;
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
    const scroller = scrollerRef.current;
    const grab = grabRef.current;
    if (!dialog || !scroller || !grab) return;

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
        dialog.style.setProperty("--sheet-translate-y", `${pendingY}px`);
      });
    };

    const finishClose = () => {
      window.clearTimeout(settleTimer);
      onCloseRef.current();
    };

    const animateTo = (y: number, after?: () => void) => {
      const duration = sheetSettleMs(reducedMotion());
      dialog.dataset.sheetMotion = duration === 0 ? "instant" : "settle";
      dialog.style.setProperty("--sheet-translate-y", `${y}px`);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => after?.(), duration);
    };

    const animateClose = () => {
      if (closing) return;
      closing = true;
      dragging = false;
      tracking = null;
      const distance = dialog.getBoundingClientRect().height + 32;
      animateTo(distance, finishClose);
    };
    closeRef.current = animateClose;

    const settleBack = () => {
      dragging = false;
      animateTo(0);
    };

    const begin = (fromHandle: boolean, id: number, x: number, y: number, target: EventTarget | null) => {
      if (closing) return;
      if (!fromHandle && isSheetFormControl(target)) {
        tracking = {
          pointerId: id,
          fromHandle,
          startX: x,
          startY: y,
          startTime: performance.now(),
          scrollTop: scroller.scrollTop,
          phase: "ignore",
        };
        return;
      }
      tracking = {
        pointerId: id,
        fromHandle,
        startX: x,
        startY: y,
        startTime: performance.now(),
        scrollTop: scroller.scrollTop,
        phase: "undecided",
      };
    };

    const move = (id: number, x: number, y: number, event: Event) => {
      if (!tracking || tracking.pointerId !== id || closing) return;
      const deltaY = y - tracking.startY;
      const deltaX = x - tracking.startX;
      const phase = nextSheetGesturePhase({
        phase: tracking.phase,
        fromHandle: tracking.fromHandle,
        formControl: false,
        scrollTop: tracking.scrollTop,
        deltaY,
        deltaX,
      });
      tracking.phase = phase;
      if (phase !== "dismiss") return;
      if (event.cancelable) event.preventDefault();
      dragging = true;
      dialog.dataset.sheetMotion = "drag";
      if (tracking.scrollTop <= 0) scroller.scrollTop = 0;
      writeOffset(sheetDragOffset(deltaY));
    };

    const end = (id: number, y: number) => {
      if (!tracking || tracking.pointerId !== id) return;
      const current = tracking;
      tracking = null;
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
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      begin(true, event.pointerId, event.clientX, event.clientY, event.target);
    };
    const onScrollPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      begin(false, event.pointerId, event.clientX, event.clientY, event.target);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      move(event.pointerId, event.clientX, event.clientY, event);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      end(event.pointerId, event.clientY);
    };

    const onGrabTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      begin(true, touch.identifier, touch.clientX, touch.clientY, event.target);
    };
    const onScrollTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      begin(false, touch.identifier, touch.clientX, touch.clientY, event.target);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      move(touch.identifier, touch.clientX, touch.clientY, event);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      end(touch.identifier, touch.clientY);
    };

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
        fitSheetToVisibleViewport(dialog, tall);
      });
    };

    scheduleFit();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", scheduleFit);
    viewport?.addEventListener("scroll", scheduleFit);
    grab.addEventListener("pointerdown", onGrabPointerDown);
    scroller.addEventListener("pointerdown", onScrollPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    grab.addEventListener("touchstart", onGrabTouchStart, { passive: true });
    scroller.addEventListener("touchstart", onScrollTouchStart, { passive: true });
    grab.addEventListener("touchmove", onTouchMove, { passive: false });
    scroller.addEventListener("touchmove", onTouchMove, { passive: false });
    grab.addEventListener("touchend", onTouchEnd);
    scroller.addEventListener("touchend", onTouchEnd);
    grab.addEventListener("touchcancel", onTouchEnd);
    scroller.addEventListener("touchcancel", onTouchEnd);
    scroller.addEventListener("focusin", onFocusIn);

    return () => {
      closeRef.current = () => {};
      window.cancelAnimationFrame(raf);
      window.cancelAnimationFrame(fitFrame);
      window.clearTimeout(settleTimer);
      viewport?.removeEventListener("resize", scheduleFit);
      viewport?.removeEventListener("scroll", scheduleFit);
      grab.removeEventListener("pointerdown", onGrabPointerDown);
      scroller.removeEventListener("pointerdown", onScrollPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      grab.removeEventListener("touchstart", onGrabTouchStart);
      scroller.removeEventListener("touchstart", onScrollTouchStart);
      grab.removeEventListener("touchmove", onTouchMove);
      scroller.removeEventListener("touchmove", onTouchMove);
      grab.removeEventListener("touchend", onTouchEnd);
      scroller.removeEventListener("touchend", onTouchEnd);
      grab.removeEventListener("touchcancel", onTouchEnd);
      scroller.removeEventListener("touchcancel", onTouchEnd);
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
      <div className="flex h-full min-h-0 w-full flex-col">
        <div className="relative flex h-11 shrink-0 items-center justify-center border-b border-[var(--border)]">
          <div ref={grabRef} className="bottom-sheet-grab absolute inset-y-0 left-0 right-14" aria-hidden="true" />
          <span className="pointer-events-none h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden />
          <button
            type="button"
            className="absolute right-1 grid h-11 min-h-11 w-11 min-w-11 place-items-center rounded-xl text-xl text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Fechar"
            onClick={() => closeRef.current()}
          >
            <span aria-hidden>×</span>
          </button>
        </div>
        <div ref={scrollerRef} className="bottom-sheet-body" data-testid="bottom-sheet-scroller">
          {children}
        </div>
      </div>
    </dialog>
  );
}
