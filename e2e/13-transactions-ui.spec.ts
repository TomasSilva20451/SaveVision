import { expect, test } from "@playwright/test";

const desktop = { width: 1440, height: 900 } as const;
const mobile = { width: 390, height: 844 } as const;

test.describe("Transações — desktop", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(desktop);
  });

  test("abre a página com indicadores e gráficos do período", async ({ page }) => {
    await page.goto("/transacoes");
    const panel = page.getByTestId("transactions-desktop-panel");
    await expect(page.getByRole("heading", { name: "Transações", level: 1 })).toBeVisible();
    await expect(panel.getByText("Entradas", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Entradas e saídas" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Despesas por categoria" })).toBeVisible();
  });

  test("filtra o mês atual e um mês passado", async ({ page }) => {
    await page.goto("/transacoes");
    const month = page.getByTestId("transactions-desktop-panel").getByLabel("Mês");
    await expect(month).toBeVisible();
    await expect(month).toHaveValue(/^\d{4}-\d{2}$/);
    await expect(month.locator("option")).toHaveCount(24);
    const previous = await month.locator("option").nth(1).getAttribute("value");
    expect(previous).toMatch(/^\d{4}-\d{2}$/);
    await month.selectOption(previous!);
    await expect(page).toHaveURL(new RegExp(`period=${previous}`));
    await expect(month).toHaveValue(previous!);
  });

  test("pesquisa sem resultados e limpa filtros", async ({ page }) => {
    await page.goto("/transacoes");
    const panel = page.getByTestId("transactions-desktop-panel");
    await panel.getByPlaceholder("Pesquisar por descrição").fill("movimento-inexistente-e2e");
    await panel.getByRole("button", { name: "Filtrar" }).click();
    await expect(panel.getByText("Nenhum movimento corresponde a estes filtros.")).toBeVisible();
    await panel.getByRole("link", { name: "Limpar filtros" }).click();
    await expect(page).toHaveURL(/\/transacoes$/);
  });

  test("nova transação abre transferência e permite cancelar", async ({ page }) => {
    await page.goto("/transacoes");
    await page.getByRole("button", { name: "Nova transação" }).click();
    await expect(page.getByRole("heading", { name: "Nova transação" })).toBeVisible();
    await expect(page.getByText("Categorização local")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sugerir novamente" })).toBeDisabled();
    await page.getByRole("button", { name: "Receita" }).click();
    await page.getByRole("button", { name: "Transferência" }).click();
    await expect(page.getByRole("button", { name: "Registar transferência" })).toBeVisible();
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByRole("heading", { name: "Nova transação" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Nova transação" })).toBeFocused();
  });

  test("painel de revisão de categorização abre com review=1", async ({ page }) => {
    await page.goto("/transacoes?review=1");
    await expect(
      page.getByRole("heading", { name: "Sugestões pendentes de categorização" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Gerar sugestões" })).toBeVisible();
  });

  test("proteção de privacidade desfoca os valores sem os substituir por pontos", async ({ page }) => {
    await page.goto("/transacoes");
    await page.getByRole("button", { name: "Ocultar montantes" }).click();

    const protectedValues = page.getByTestId("transactions-desktop-panel").locator("[data-privacy-sensitive]");
    await expect(protectedValues.first()).toBeVisible();
    expect(await protectedValues.count()).toBeGreaterThan(0);
    expect((await protectedValues.allTextContents()).join(" ")).not.toContain("••••");
    await expect(protectedValues.first()).toHaveCSS("filter", /blur\(/);

    await page.getByRole("button", { name: "Mostrar montantes" }).click();
    await expect(page.locator("[data-privacy-sensitive]")).toHaveCount(0);
  });

  test("filtros cabem na página e o drawer abre à direita", async ({ page }) => {
    await page.goto("/transacoes");
    const fits = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    expect(await fits()).toBe(true);
    await page.getByText("Mais filtros").click();
    await expect(page.getByLabel("De", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Até", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Nova transação" }).click();
    const dialog = page.getByRole("dialog", { name: "Nova transação" });
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(box!.x).toBeGreaterThan(400);
    expect(box!.x + box!.width).toBeGreaterThan((viewport?.width ?? 0) - 8);
    expect(await fits()).toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});

test.describe("Transações — mobile", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(mobile);
  });

  test("mostra lista agrupada e esconde a tabela", async ({ page }) => {
    await page.goto("/transacoes");
    await expect(page.getByTestId("mobile-transactions-list")).toBeVisible();
    await expect(page.getByTestId("desktop-transactions-table")).toBeHidden();
    await expect(page.getByPlaceholder("Pesquisar movimentos")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Resultado do período" })).toBeVisible();
  });

  test("filtros em bottom sheet", async ({ page }) => {
    await page.goto("/transacoes");
    await page.getByRole("button", { name: "Filtrar movimentos" }).click();
    await expect(page.getByRole("heading", { name: "Filtros" })).toBeVisible();
    await page.getByRole("button", { name: "Fechar" }).click();
    await expect(page.getByRole("heading", { name: "Filtros" })).toBeHidden();
  });
});