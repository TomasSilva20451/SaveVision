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