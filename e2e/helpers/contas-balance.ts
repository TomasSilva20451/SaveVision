import { expect, type Page } from "@playwright/test";

export async function readFirstAccountBalance(page: Page) {
  const row = page.locator("tr").filter({ has: page.locator('a[href^="/contas/"]') }).first();
  await expect(row).toBeVisible({ timeout: 20_000 });
  const balance = await row.getByTestId("account-balance").textContent();
  return balance?.trim() ?? "";
}