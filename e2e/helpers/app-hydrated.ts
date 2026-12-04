import type { Page } from "@playwright/test";

export async function waitForAppHydrated(page: Page): Promise<void> {
  await page.waitForFunction(
    () => document.documentElement.dataset.appHydrated === "true",
    undefined,
    { timeout: 15_000 },
  );
}