import { describe, expect, it, vi } from "vitest";
import {
  armPageScrollCapture,
  lockPageScroll,
  resetScrollLockPeak,
  resolveScrollLockSnapshot,
} from "./bottom-sheet-scroll-lock";

function style() {
  return {
    overflow: "visible",
    position: "relative",
    top: "1px",
    left: "2px",
    right: "3px",
    width: "90%",
    overscrollBehavior: "auto",
    scrollBehavior: "smooth",
  } as CSSStyleDeclaration;
}

describe("bloqueio da página por trás do bottom sheet", () => {
  it("fixa a página na posição atual e restaura-a ao fechar", () => {
    const bodyStyle = style();
    const htmlStyle = style();
    const scrollTo = vi.fn();
    const windowObject = { scrollX: 12, scrollY: 480, scrollTo } as unknown as Window;
    const documentObject = {
      body: { style: bodyStyle },
      documentElement: { style: htmlStyle },
    } as unknown as Document;

    const lock = lockPageScroll(windowObject, documentObject);

    expect(lock).toMatchObject({ x: 12, y: 480 });
    expect(bodyStyle.position).toBe("fixed");
    expect(bodyStyle.top).toBe("-480px");
    expect(bodyStyle.left).toBe("-12px");
    expect(bodyStyle.overflow).toBe("hidden");
    expect(htmlStyle.overscrollBehavior).toBe("none");

    lock.release();

    expect(bodyStyle.position).toBe("relative");
    expect(bodyStyle.top).toBe("1px");
    expect(bodyStyle.left).toBe("2px");
    expect(bodyStyle.overflow).toBe("visible");
    expect(htmlStyle.overscrollBehavior).toBe("auto");
    expect(scrollTo).toHaveBeenCalledWith({ left: 12, top: 480, behavior: "auto" });
  });

  it("congela o scroll do pointerdown quando o clique rebenta a posição antes do lock", () => {
    resetScrollLockPeak();
    const bodyStyle = style();
    const htmlStyle = style();
    const scrollTo = vi.fn();
    const windowObject = { scrollX: 0, scrollY: 0, scrollTo } as unknown as Window;
    const documentObject = {
      body: { style: bodyStyle, scrollTop: 0 },
      documentElement: { style: htmlStyle, scrollTop: 0 },
    } as unknown as Document;

    (windowObject as { scrollY: number }).scrollY = 480;
    armPageScrollCapture(windowObject, documentObject);
    (windowObject as { scrollY: number }).scrollY = 0;
    const resolved = resolveScrollLockSnapshot(windowObject, documentObject);

    expect(resolved).toEqual({ x: 0, y: 480 });
    const lock = lockPageScroll(windowObject, documentObject, resolved);
    expect(bodyStyle.top).toBe("-480px");

    lock.release();
  });

  it("não reutiliza um scroll antigo depois de o utilizador voltar para cima", () => {
    resetScrollLockPeak();
    const windowObject = { scrollX: 0, scrollY: 28, scrollTo: vi.fn() } as unknown as Window;
    const documentObject = {
      body: { style: style(), scrollTop: 0 },
      documentElement: { style: style(), scrollTop: 0 },
    } as unknown as Document;

    expect(resolveScrollLockSnapshot(windowObject, documentObject)).toEqual({ x: 0, y: 28 });
  });

  it("usa o snapshot capturado à abertura quando a janela já rolou antes do lock", () => {
    const bodyStyle = style();
    const htmlStyle = style();
    const scrollTo = vi.fn();
    const windowObject = { scrollX: 0, scrollY: 90, scrollTo } as unknown as Window;
    const documentObject = {
      body: { style: bodyStyle, scrollTop: 0 },
      documentElement: { style: htmlStyle, scrollTop: 0 },
    } as unknown as Document;

    const lock = lockPageScroll(windowObject, documentObject, { x: 0, y: 480 });

    expect(bodyStyle.top).toBe("-480px");
    lock.release();
    expect(scrollTo).toHaveBeenCalledWith({ left: 0, top: 480, behavior: "auto" });
  });
});
