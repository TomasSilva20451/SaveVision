import { expect, test } from "@playwright/test";
import { installScrollProbe, readScrollProbe, seedTallBackgroundScroll } from "./helpers/page-scroll";

const mobile = { width: 390, height: 844 } as const;

const panels = [
  { route: "/contas", button: /Adicionar conta/, heading: "Nova conta" },
  { route: "/orcamentos", button: /Novo orçamento/, heading: "Novo orçamento" },
  { route: "/despesas-recorrentes", button: /Nova despesa recorrente/, heading: "Nova despesa recorrente" },
  { route: "/receitas", button: /Nova receita/, heading: "Nova receita" },
  { route: "/patrimonio", button: /Novo ativo ou passivo/, heading: "Novo ativo ou passivo" },
  { route: "/investimentos", button: /Adicionar posição/, heading: "Adicionar posição" },
  { route: "/transacoes", button: /Nova transação/, heading: "Nova transação" },
  { route: "/transacoes", button: /Filtrar movimentos/, heading: "Filtros" },
] as const;

test.describe("Painéis mobile — scroll isolado", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(mobile);
  });

  for (const panel of panels) {
    test(`${panel.heading} não desloca a página de fundo`, async ({ page }) => {
      await page.goto(panel.route);
      await seedTallBackgroundScroll(page);
      await installScrollProbe(page);

      const openButton = page.getByRole("button", { name: panel.button });
      await openButton.scrollIntoViewIfNeeded();
      await openButton.click();
      const backgroundScroll = await readScrollProbe(page);
      const sheet = page.getByTestId("bottom-sheet");
      const scroller = sheet.getByTestId("bottom-sheet-scroller");
      await expect(sheet.getByRole("heading", { name: panel.heading })).toBeVisible();
      await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBe(0);
      await expect.poll(() => page.evaluate(() => document.body.style.position)).toBe("fixed");
      await expect.poll(() => page.evaluate(() => document.body.style.top)).toBe(`${-backgroundScroll}px`);

      const firstControl = scroller.locator("input:not([type=hidden]), select, textarea").first();
      if (await firstControl.count()) await firstControl.focus();
      await scroller.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      await expect.poll(() => page.evaluate(() => document.body.style.top)).toBe(`${-backgroundScroll}px`);

      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(backgroundScroll);
    });
  }
});
