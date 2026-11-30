"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

const DISMISS_DRAG_PX = 64;

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  titleId: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
  tall?: boolean;
  children: ReactNode;
};

function isFormControl(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest("input, textarea, select, button, a, label"));
}

export function BottomSheet({ open, onClose, titleId, returnFocusRef, tall, children }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const grabRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef(0);
  const [dragOffset, setDragOffset] = useState(0);

  const requestClose = useCallback(() => {
    dragOffsetRef.current = 0;
    setDragOffset(0);
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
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

    const viewport = window.visualViewport;
    const fitToVisibleScreen = () => {
      const visibleHeight = viewport?.height ?? window.innerHeight;
      const obscuredBottom = viewport
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
        : 0;
      const height = Math.max(280, Math.round(visibleHeight - (tall ? 12 : 28)));
      dialog.style.bottom = `${Math.round(obscuredBottom)}px`;
      dialog.style.height = `${height}px`;
      dialog.style.maxHeight = `${height}px`;
    };
    fitToVisibleScreen();
    viewport?.addEventListener("resize", fitToVisibleScreen);
    viewport?.addEventListener("scroll", fitToVisibleScreen);

    let startY = 0;
    let pulling = false;

    const beginPull = (clientY: number) => {
      startY = clientY;
      pulling = true;
    };
    const movePull = (clientY: number, event: TouchEvent, fromGrab: boolean) => {
      if (!pulling) return;
      const delta = clientY - startY;
      if (delta <= 0 || (!fromGrab && scroller.scrollTop > 0)) {
        if (dragOffsetRef.current !== 0) {
          dragOffsetRef.current = 0;
          setDragOffset(0);
        }
        return;
      }
      event.preventDefault();
      dragOffsetRef.current = delta;
      setDragOffset(delta);
    };
    const endPull = () => {
      if (!pulling) return;
      pulling = false;
      if (dragOffsetRef.current >= DISMISS_DRAG_PX) requestClose();
      else {
        dragOffsetRef.current = 0;
        setDragOffset(0);
      }
    };

    const onGrabStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      beginPull(event.touches[0].clientY);
    };
    const onGrabMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      movePull(event.touches[0].clientY, event, true);
    };
    const onScrollStart = (event: TouchEvent) => {
      if (event.touches.length !== 1 || isFormControl(event.target) || scroller.scrollTop > 0) return;
      beginPull(event.touches[0].clientY);
    };
    const onScrollMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      movePull(event.touches[0].clientY, event, false);
    };

    grab.addEventListener("touchstart", onGrabStart, { passive: true });
    grab.addEventListener("touchmove", onGrabMove, { passive: false });
    grab.addEventListener("touchend", endPull);
    grab.addEventListener("touchcancel", endPull);
    scroller.addEventListener("touchstart", onScrollStart, { passive: true });
    scroller.addEventListener("touchmove", onScrollMove, { passive: false });
    scroller.addEventListener("touchend", endPull);
    scroller.addEventListener("touchcancel", endPull);

    return () => {
      viewport?.removeEventListener("resize", fitToVisibleScreen);
      viewport?.removeEventListener("scroll", fitToVisibleScreen);
      grab.removeEventListener("touchstart", onGrabStart);
      grab.removeEventListener("touchmove", onGrabMove);
      grab.removeEventListener("touchend", endPull);
      grab.removeEventListener("touchcancel", endPull);
      scroller.removeEventListener("touchstart", onScrollStart);
      scroller.removeEventListener("touchmove", onScrollMove);
      scroller.removeEventListener("touchend", endPull);
      scroller.removeEventListener("touchcancel", endPull);
    };
  }, [open, requestClose, tall]);

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      className={tall ? "bottom-sheet bottom-sheet-tall" : "bottom-sheet"}
      aria-modal="true"
      aria-labelledby={titleId}
      onClose={() => {
        dragOffsetRef.current = 0;
        setDragOffset(0);
        onClose();
        returnFocusRef?.current?.focus();
      }}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <div
        className={`flex h-full min-h-0 w-full flex-col ${dragOffset > 0 ? "" : "transition-transform duration-200"}`}
        style={dragOffset > 0 ? { transform: `translateY(${dragOffset}px)` } : undefined}
      >
        <div
          ref={grabRef}
          className="bottom-sheet-grab flex h-11 shrink-0 touch-none items-center justify-center"
          aria-label="Desliza para baixo para fechar"
        >
          <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden />
        </div>
        <div ref={scrollerRef} className="bottom-sheet-body">
          {children}
        </div>
      </div>
    </dialog>
  );
}
