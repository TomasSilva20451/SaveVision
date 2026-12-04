"use client";

import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { sheetDragOffset, sheetSettleMs, shouldDismissSheet } from "@/components/ui/bottom-sheet-gesture";
import { lockPageScroll, resolveScrollLockSnapshot } from "@/components/ui/bottom-sheet-scroll-lock";

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  titleId: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
  tall?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

type DragState = {
  pointerId: number;
  startY: number;
  startedAt: number;
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Mantém a camada dentro da área realmente visível quando o teclado do Safari abre. */
function fitLayerToVisualViewport(layer: HTMLElement) {
  const viewport = window.visualViewport;
  if (!viewport) {
    layer.style.top = "0px";
    layer.style.height = "100dvh";
    return;
  }
  layer.style.top = `${Math.max(0, Math.round(viewport.offsetTop))}px`;
  layer.style.height = `${Math.round(viewport.height)}px`;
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
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const dragFrameRef = useRef(0);
  const pendingOffsetRef = useRef(0);
  const closeTimerRef = useRef(0);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const paintDragOffset = useCallback((offset: number) => {
    pendingOffsetRef.current = offset;
    if (dragFrameRef.current) return;
    dragFrameRef.current = window.requestAnimationFrame(() => {
      dragFrameRef.current = 0;
      const panel = panelRef.current;
      if (!panel) return;
      panel.style.transition = "none";
      panel.style.transform = `translate3d(0, ${pendingOffsetRef.current}px, 0)`;
      panel.dataset.sheetMotion = "drag";
    });
  }, []);

  const finishClose = useCallback(() => {
    window.clearTimeout(closeTimerRef.current);
    closingRef.current = false;
    dragRef.current = null;
    onCloseRef.current();
  }, []);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    const panel = panelRef.current;
    const layer = layerRef.current;
    if (!panel || !layer) {
      finishClose();
      return;
    }

    closingRef.current = true;
    dragRef.current = null;
    window.cancelAnimationFrame(dragFrameRef.current);
    dragFrameRef.current = 0;
    const duration = sheetSettleMs(prefersReducedMotion());
    panel.dataset.sheetMotion = duration === 0 ? "instant" : "closing";
    panel.style.transition = duration === 0 ? "none" : `transform ${duration}ms cubic-bezier(0.32, 0.72, 0, 1)`;
    panel.style.transform = `translate3d(0, ${panel.getBoundingClientRect().height + 32}px, 0)`;
    layer.dataset.state = "closing";
    closeTimerRef.current = window.setTimeout(finishClose, duration + 24);
  }, [finishClose]);

  const settleBack = useCallback(() => {
    const panel = panelRef.current;
    if (!panel) return;
    window.cancelAnimationFrame(dragFrameRef.current);
    dragFrameRef.current = 0;
    const duration = sheetSettleMs(prefersReducedMotion());
    panel.dataset.sheetMotion = duration === 0 ? "instant" : "settle";
    panel.style.transition = duration === 0 ? "none" : `transform ${duration}ms cubic-bezier(0.32, 0.72, 0, 1)`;
    panel.style.transform = "translate3d(0, 0, 0)";
    window.setTimeout(() => {
      if (dragRef.current || closingRef.current) return;
      panel.style.transition = "none";
      panel.style.transform = "";
    }, duration + 32);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const snapshot = resolveScrollLockSnapshot(window, document);
    const pageScrollLock = lockPageScroll(window, document, snapshot);
    return () => {
      pageScrollLock.release();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const layer = layerRef.current;
    const scroller = scrollerRef.current;
    if (!layer || !scroller) return;
    const focusTarget = returnFocusRef?.current;

    closingRef.current = false;
    layer.dataset.state = "open";
    scroller.scrollTop = 0;
    scroller.scrollLeft = 0;
    if (panelRef.current) {
      panelRef.current.style.transition = "none";
      panelRef.current.style.transform = "";
      panelRef.current.dataset.sheetMotion = "open";
    }
    fitLayerToVisualViewport(layer);
    panelRef.current?.focus({ preventScroll: true });

    let resizeFrame = 0;
    const fit = () => {
      if (resizeFrame || closingRef.current || dragRef.current) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        fitLayerToVisualViewport(layer);
      });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      requestClose();
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches("input, textarea, select")) return;
      window.setTimeout(() => {
        const scrollerRect = scroller.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const above = targetRect.top - scrollerRect.top;
        const below = targetRect.bottom - scrollerRect.bottom;
        if (above < 8) scroller.scrollTop += above - 8;
        else if (below > 8) scroller.scrollTop += below + 8;
      }, 50);
    };

    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    window.addEventListener("keydown", onKeyDown);
    scroller.addEventListener("focusin", onFocusIn);

    return () => {
      window.cancelAnimationFrame(resizeFrame);
      window.cancelAnimationFrame(dragFrameRef.current);
      window.clearTimeout(closeTimerRef.current);
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      window.removeEventListener("keydown", onKeyDown);
      scroller.removeEventListener("focusin", onFocusIn);
      window.requestAnimationFrame(() => focusTarget?.focus({ preventScroll: true }));
    };
  }, [open, requestClose, returnFocusRef]);

  const onHandlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (closingRef.current || !event.isPrimary) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startedAt: performance.now(),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHandlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || closingRef.current) return;
    paintDragOffset(sheetDragOffset(event.clientY - drag.startY));
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const offset = sheetDragOffset(event.clientY - drag.startY);
    const elapsed = performance.now() - drag.startedAt;
    if (shouldDismissSheet(offset, elapsed)) requestClose();
    else settleBack();
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={layerRef}
      className={`bottom-sheet-layer ${tall ? "bottom-sheet-tall" : ""}`}
      data-testid="bottom-sheet"
      data-state="open"
    >
      <button
        type="button"
        className="bottom-sheet-backdrop"
        aria-label="Fechar painel"
        tabIndex={-1}
        onClick={requestClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        className="bottom-sheet-panel"
        data-testid="bottom-sheet-panel"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div
          className="bottom-sheet-grab relative flex h-12 shrink-0 items-center justify-center"
          role="presentation"
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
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
    </div>,
    document.body,
  );
}
