"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";

const DISMISS_DRAG_PX = 72;

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  titleId: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
  tall?: boolean;
  children: ReactNode;
};

export function BottomSheet({ open, onClose, titleId, returnFocusRef, tall, children }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragging = useRef(false);
  const dragStartY = useRef(0);
  const [dragOffset, setDragOffset] = useState(0);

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

  const requestClose = useCallback(() => {
    setDragOffset(0);
    onClose();
  }, [onClose]);

  const finishDrag = useCallback(
    (clientY: number) => {
      if (!dragging.current) return;
      dragging.current = false;
      const delta = clientY - dragStartY.current;
      if (delta >= DISMISS_DRAG_PX) requestClose();
      else setDragOffset(0);
    },
    [requestClose],
  );

  function onGrabPointerDown(event: PointerEvent<HTMLDivElement>) {
    dragging.current = true;
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onGrabPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    setDragOffset(Math.max(0, event.clientY - dragStartY.current));
  }

  function onGrabPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    finishDrag(event.clientY);
  }

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      className={tall ? "bottom-sheet bottom-sheet-tall" : "bottom-sheet"}
      aria-modal="true"
      aria-labelledby={titleId}
      onClose={() => {
        requestClose();
        returnFocusRef?.current?.focus();
      }}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <div
        className={`flex h-full min-h-0 w-full flex-col ${dragOffset > 0 ? "" : "transition-transform duration-200"}`}
        style={open && dragOffset > 0 ? { transform: `translateY(${dragOffset}px)` } : undefined}
      >
        <div
          className="bottom-sheet-grab flex shrink-0 touch-none flex-col items-center px-4 pb-1 pt-2"
          onPointerDown={onGrabPointerDown}
          onPointerMove={onGrabPointerMove}
          onPointerUp={onGrabPointerUp}
          onPointerCancel={onGrabPointerUp}
        >
          <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden />
          <span className="sr-only">Desliza para baixo para fechar</span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      </div>
    </dialog>
  );
}