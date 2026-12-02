type ScrollWindow = Pick<Window, "scrollX" | "scrollY" | "scrollTo">;
type ScrollDocument = Pick<Document, "body" | "documentElement">;

export type PageScrollLock = {
  x: number;
  y: number;
  release: () => void;
};

/** O clique faz scroll antes do React pintar; guardamos a posição do pointerdown. */
const FREEZE_MS = 700;

let frozenScroll: { x: number; y: number } | null = null;
let frozenAt = 0;

function rememberFrozen(windowObject: ScrollWindow, documentObject: ScrollDocument) {
  frozenScroll = readPageScrollOffsets(windowObject, documentObject);
  frozenAt = Date.now();
}

export function resetScrollLockPeak(): void {
  frozenScroll = null;
  frozenAt = 0;
}

function frozenIsFresh(): boolean {
  return frozenScroll !== null && Date.now() - frozenAt < FREEZE_MS;
}

function installScrollArming() {
  if (typeof document === "undefined") return;
  const arm = () => {
    rememberFrozen(window, document);
  };
  document.addEventListener("pointerdown", arm, { capture: true, passive: true });
  document.addEventListener("touchstart", arm, { capture: true, passive: true });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") arm();
  }, { capture: true });
}

if (typeof document !== "undefined") {
  installScrollArming();
}

/** Usado em testes para simular o instante antes de abrir um painel. */
export function armPageScrollCapture(
  windowObject: ScrollWindow = window,
  documentObject: ScrollDocument = document,
): void {
  rememberFrozen(windowObject, documentObject);
}

export function resolveScrollLockSnapshot(
  windowObject: ScrollWindow,
  documentObject: ScrollDocument,
): { x: number; y: number } {
  if (frozenIsFresh() && frozenScroll) return frozenScroll;
  return readPageScrollOffsets(windowObject, documentObject);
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
  resetScrollLockPeak();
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
