import type { Page } from "@playwright/test";

/** Espelha `readPageScrollOffsets` — posição que o bottom sheet deve congelar. */
export async function readPageScrollY(page: Page): Promise<number> {
  return page.evaluate(() =>
    Math.max(window.scrollY, document.documentElement.scrollTop, document.body.scrollTop ?? 0),
  );
}

export async function seedTallBackgroundScroll(page: Page, y = 480): Promise<void> {
  await page.evaluate((scrollY) => {
    document.body.style.minHeight = "220vh";
    window.scrollTo(0, scrollY);
  }, y);
}

/** Posição lida no pointerdown — a mesma que o bottom sheet deve congelar. */
export async function installScrollProbe(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.addEventListener(
      "pointerdown",
      () => {
        const y = Math.max(
          window.scrollY,
          document.documentElement.scrollTop,
          document.body.scrollTop || 0,
        );
        (window as unknown as { __fintwinScrollAtPointerDown?: number }).__fintwinScrollAtPointerDown = y;
      },
      { capture: true },
    );
  });
}

export async function readScrollProbe(page: Page): Promise<number> {
  return page.evaluate(() => {
    const value = (window as unknown as { __fintwinScrollAtPointerDown?: number }).__fintwinScrollAtPointerDown;
    if (typeof value !== "number") throw new Error("scroll probe em falta");
    return value;
  });
}