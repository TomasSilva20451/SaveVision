import { expect, test } from "@playwright/test";
import { waitForAppHydrated } from "./helpers/app-hydrated";
import { installScrollProbe, readScrollProbe, seedTallBackgroundScroll } from "./helpers/page-scroll";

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
    await waitForAppHydrated(page);
    const month = page.getByTestId("transactions-desktop-panel").getByLabel("Mês");
    await expect(month).toBeVisible();
    await expect(month).toHaveValue(/^\d{4}-\d{2}$/);
    await expect(month.locator("option")).toHaveCount(24);
    const previous = await month.locator("option").nth(1).getAttribute("value");
    expect(previous).toMatch(/^\d{4}-\d{2}$/);
    const periodPattern = new RegExp(
      `period=${previous!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
    );
    await month.selectOption(previous!);
    await expect(page).toHaveURL(periodPattern, { timeout: 20_000 });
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
    const sheet = page.getByTestId("bottom-sheet");
    await expect(sheet.getByRole("heading", { name: "Filtros" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Filtrar movimentos" })).toBeFocused();
  });

  test("filtros e nova transação fazem scroll até às ações", async ({ page }) => {
    await page.goto("/transacoes");
    await page.getByRole("button", { name: "Filtrar movimentos" }).click();
    const sheet = page.getByTestId("bottom-sheet");
    const scroller = sheet.getByTestId("bottom-sheet-scroller");
    const filterScroll = await scroller.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
      return { scrollHeight: element.scrollHeight, clientHeight: element.clientHeight, scrollTop: element.scrollTop };
    });
    if (filterScroll.scrollHeight > filterScroll.clientHeight) {
      expect(filterScroll.scrollTop).toBeGreaterThan(0);
    }
    const footer = sheet.getByTestId("bottom-sheet-footer");
    await expect(footer.getByRole("button", { name: "Aplicar filtros" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "Limpar filtros" })).toBeVisible();
    await expect(
      sheet.evaluate((element) => {
        const scroller = element.querySelector('[data-testid="bottom-sheet-scroller"]');
        const actions = element.querySelector('[data-testid="bottom-sheet-footer"]');
        return Boolean(scroller && actions && !scroller.contains(actions));
      }),
    ).resolves.toBe(true);
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Nova transação" }).click();
    const transactionSheet = page.getByTestId("bottom-sheet");
    const transactionScroll = await transactionSheet.getByTestId("bottom-sheet-scroller").evaluate((element) => {
      element.scrollTop = element.scrollHeight;
      return { scrollHeight: element.scrollHeight, clientHeight: element.clientHeight, scrollTop: element.scrollTop };
    });
    if (transactionScroll.scrollHeight > transactionScroll.clientHeight) {
      expect(transactionScroll.scrollTop).toBeGreaterThan(0);
    }
    const submit = transactionSheet.getByTestId("bottom-sheet-footer").getByRole("button", {
      name: "Registar despesa",
    });
    await expect(submit).toBeVisible();
    await submit.click();
    await expect(transactionSheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(transactionSheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Nova transação" })).toBeFocused();
  });

  test("bloqueia a página de fundo e nova transação abre sempre no topo", async ({ page }) => {
    await page.goto("/transacoes");
    await seedTallBackgroundScroll(page);
    await installScrollProbe(page);

    const openTransaction = page.getByRole("button", { name: "Nova transação" });
    await openTransaction.scrollIntoViewIfNeeded();
    await openTransaction.click();
    const backgroundScroll = await readScrollProbe(page);
    const sheet = page.getByTestId("bottom-sheet");
    const scroller = sheet.getByTestId("bottom-sheet-scroller");
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBe(0);
    await expect.poll(() => page.evaluate(() => document.body.style.position)).toBe("fixed");
    await expect.poll(() => page.evaluate(() => document.body.style.top)).toBe(`${-backgroundScroll}px`);

    await scroller.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await scroller.locator("input, select, textarea").first().focus();
    await expect.poll(() => page.evaluate(() => document.body.style.top)).toBe(`${-backgroundScroll}px`);

    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(backgroundScroll);

    await page.getByRole("button", { name: "Nova transação" }).click();
    await expect.poll(() => page.getByTestId("bottom-sheet-scroller").evaluate((element) => element.scrollTop)).toBe(0);
  });

  test("o painel completo acompanha o arrasto e um gesto curto não fecha", async ({ page }) => {
    await page.goto("/transacoes");
    await page.getByRole("button", { name: "Filtrar movimentos" }).click();
    const sheet = page.getByTestId("bottom-sheet");
    const grab = sheet.locator(".bottom-sheet-grab");
    const box = await grab.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + 12, box!.y + 12);
    await page.mouse.down();
    await page.mouse.move(box!.x + 12, box!.y + 36, { steps: 4 });
    const panel = sheet.getByTestId("bottom-sheet-panel");
    const readPanelY = () =>
      panel.evaluate((element) => {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
        return matrix.m42;
      });
    const shortDrag = await readPanelY();
    expect(shortDrag).toBeGreaterThan(8);
    await page.mouse.up();
    await expect(sheet).toBeVisible();
    await expect.poll(readPanelY).toBe(0);

    await page.mouse.move(box!.x + 12, box!.y + 12);
    await page.mouse.down();
    await page.mouse.move(box!.x + 12, box!.y + 160, { steps: 8 });
    const longDrag = await readPanelY();
    expect(longDrag).toBeGreaterThan(88);
    await page.mouse.up();
    await expect(sheet).toBeHidden();
  });
});
