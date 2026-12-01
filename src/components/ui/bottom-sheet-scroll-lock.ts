type ScrollWindow = Pick<Window, "scrollX" | "scrollY" | "scrollTo">;
type ScrollDocument = Pick<Document, "body" | "documentElement">;

export type PageScrollLock = {
  x: number;
  y: number;
  release: () => void;
};

export function lockPageScroll(windowObject: ScrollWindow, documentObject: ScrollDocument): PageScrollLock {
  const { body, documentElement } = documentObject;
  const x = windowObject.scrollX;
  const y = windowObject.scrollY;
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
    },
  };
}
