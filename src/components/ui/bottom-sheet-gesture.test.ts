import { describe, expect, it } from "vitest";
import {
  isSheetFormControl,
  nextSheetGesturePhase,
  sheetDragOffset,
  sheetSettleMs,
  shouldDismissSheet,
} from "./bottom-sheet-gesture";

describe("gesto do bottom sheet", () => {
  it("o handle descendente fecha o painel e um arrasto curto regressa", () => {
    expect(
      nextSheetGesturePhase({
        phase: "undecided",
        fromHandle: true,
        formControl: false,
        scrollTop: 40,
        deltaY: 12,
        deltaX: 0,
      }),
    ).toBe("dismiss");
    expect(shouldDismissSheet(96, 400)).toBe(true);
    expect(shouldDismissSheet(40, 500)).toBe(false);
  });

  it("um flick descendente curto também fecha", () => {
    expect(shouldDismissSheet(36, 40)).toBe(true);
  });

  it("arrastar para cima ou para baixo com scroll faz scroll e não fecha", () => {
    expect(
      nextSheetGesturePhase({
        phase: "undecided",
        fromHandle: false,
        formControl: false,
        scrollTop: 0,
        deltaY: -20,
        deltaX: 0,
      }),
    ).toBe("scroll");
    expect(
      nextSheetGesturePhase({
        phase: "undecided",
        fromHandle: false,
        formControl: false,
        scrollTop: 24,
        deltaY: 30,
        deltaX: 0,
      }),
    ).toBe("scroll");
  });

  it("arrastar para baixo no topo pode fechar", () => {
    expect(
      nextSheetGesturePhase({
        phase: "undecided",
        fromHandle: false,
        formControl: false,
        scrollTop: 0,
        deltaY: 18,
        deltaX: 1,
      }),
    ).toBe("dismiss");
  });

  it("controlos de formulário não iniciam o gesto", () => {
    for (const tag of ["input", "textarea", "select", "button", "a", "label"]) {
      const element = {
        closest: (selector: string) => (selector.split(",").some((part) => part.trim() === tag) ? {} : null),
      } as unknown as Element;
      expect(isSheetFormControl(element)).toBe(true);
    }
    expect(isSheetFormControl({ closest: () => null } as unknown as Element)).toBe(false);
    expect(
      nextSheetGesturePhase({
        phase: "undecided",
        fromHandle: false,
        formControl: true,
        scrollTop: 0,
        deltaY: 40,
        deltaX: 0,
      }),
    ).toBe("ignore");
  });

  it("o painel só desce e ganha resistência; reduced motion encurta a animação", () => {
    expect(sheetDragOffset(-12)).toBe(0);
    expect(sheetDragOffset(40)).toBe(40);
    expect(sheetDragOffset(320)).toBeLessThan(320);
    expect(sheetSettleMs(true)).toBe(0);
    expect(sheetSettleMs(false)).toBeGreaterThan(0);
  });

  it("a fase decidida não muda a meio do gesto", () => {
    expect(
      nextSheetGesturePhase({
        phase: "scroll",
        fromHandle: false,
        formControl: false,
        scrollTop: 0,
        deltaY: 80,
        deltaX: 0,
      }),
    ).toBe("scroll");
  });
});
