type ScrollWindow = Pick<Window, "scrollX" | "scrollY" | "scrollTo">;
type ScrollDocument = Pick<Document, "body" | "documentElement">;

export type PageScrollLock = {
  x: number;
  y: number;
  release: () => void;
};

let peakScroll: { x: number; y: number } = { x: 0, y: 0 };

function bumpPeakScroll(windowObject: ScrollWindow, documentObject: ScrollDocument) {
  const current = readPageScrollOffsets(windowObject, documentObject);
  peakScroll = {
    x: Math.max(peakScroll.x, current.x),
    y: Math.max(peakScroll.y, current.y),
  };
}

export function resetScrollLockPeak(): void {
  peakScroll = { x: 0, y: 0 };
}

function installScrollArming() {
  if (typeof document === "undefined") return;
  const arm = () => {
    bumpPeakScroll(window, document);
  };
  document.addEventListener("scroll", arm, { capture: true, passive: true });
  document.addEventListener("pointerdown", arm, { capture: true, passive: true });
  document.addEventListener("touchstart", arm, { capture: true, passive: true });
}

if (typeof document !== "undefined") {
  installScrollArming();
}

/** Usado em testes para simular o instante antes de abrir um painel. */

export function armPageScrollCapture(
  windowObject: ScrollWindow = window,
  documentObject: ScrollDocument = document,
): void {
  bumpPeakScroll(windowObject, documentObject);
}

export function resolveScrollLockSnapshot(
  windowObject: ScrollWindow,
  documentObject: ScrollDocument,
): { x: number; y: number } {
  const current = readPageScrollOffsets(windowObject, documentObject);
  return {
    x: Math.max(peakScroll.x, current.x),
    y: Math.max(peakScroll.y, current.y),
  };
}

export function readPageScrollOffsets(
  windowObject: ScrollWindow,
  documentObject: ScrollDocument,
): { x: number; y: number } {
  const { body, documentElement } = documentObject;
  const y = Math.max(
    windowObject.scrollY,
    documentElement.scrollTop ?? 0,
    body.scrollTop ?? 0,
  );
  const x = Math.max(
    windowObject.scrollX,
    documentElement.scrollLeft ?? 0,
    body.scrollLeft ?? 0,
  );
  return { x, y };
}

export function lockPageScroll(
  windowObject: ScrollWindow,
  documentObject: ScrollDocument,
  snapshot?: { x: number; y: number },
): PageScrollLock {
  const { body, documentElement } = documentObject;
  const { x, y } = snapshot ?? readPageScrollOffsets(windowObject, documentObject);
  const previous = {
    bodyOverflow: body.style.overflow,
    bodyPosition: body.style.position,
    bodyTop: body.style.top,
    bodyLeft: body.style.left,
    bodyRight: body.style.right,
    bodyWidth: body.style.width,
    htmlOverflow: documentElement.style.overflow,
    htmlOverscrollBehavior: documentElement.style.overscrollBehavior,
    htmlScrollBehavior: documentElement.style.scrollBehavior,
  };

  documentElement.style.scrollBehavior = "auto";
  documentElement.style.overscrollBehavior = "none";
  documentElement.style.overflow = "hidden";
  body.style.overflow = "hidden";
  body.style.position = "fixed";
  body.style.top = `${-y}px`;
  body.style.left = `${-x}px`;
  body.style.right = "0";
  body.style.width = "100%";

  return {
    x,
    y,
    release: () => {
      body.style.overflow = previous.bodyOverflow;
      body.style.position = previous.bodyPosition;
      body.style.top = previous.bodyTop;
      body.style.left = previous.bodyLeft;
      body.style.right = previous.bodyRight;
      body.style.width = previous.bodyWidth;
      documentElement.style.overflow = previous.htmlOverflow;
      documentElement.style.overscrollBehavior = previous.htmlOverscrollBehavior;
      windowObject.scrollTo({ left: x, top: y, behavior: "auto" });
      documentElement.style.scrollBehavior = previous.htmlScrollBehavior;
      resetScrollLockPeak();
    },
  };
}
