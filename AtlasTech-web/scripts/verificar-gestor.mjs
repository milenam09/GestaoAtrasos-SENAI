import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { chromium } = await import(
  pathToFileURL(path.join(process.env.PLAYWRIGHT_MODULE, "index.mjs"))
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1024 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const base = process.env.ATLAS_VISUAL_URL || "http://127.0.0.1:5175";
const out = path.resolve("TestResults/gestor");
fs.mkdirSync(out, { recursive: true });
try {
  await page.goto(base + "/login");
  await page
    .getByLabel("E-mail", { exact: true })
    .fill(process.env.ATLAS_TEST_EMAIL);
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.ATLAS_TEST_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL("**/aqv/inicio");
  for (const [w, h] of [
    [1440, 1024],
    [360, 800],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const rota of [
      "inicio",
      "ocorrencias",
      "turmas",
      "alunos",
      "alunos/ranking",
      "relatorios",
      "turmas/nova",
      "ocorrencias/nova",
      "perfil",
    ]) {
      await page.goto(base + "/aqv/" + rota);
      await page.waitForTimeout(800);
      await page.waitForFunction(
        () =>
          ![...document.querySelectorAll("[role=status]")].some(
            (e) => e.textContent.trim() === "Carregando…",
          ),
      );
      await page.evaluate(() => document.fonts.ready);
      const alerts = await page.locator('[role="alert"]').allTextContents();
      if (alerts.length) throw Error(rota + ": " + alerts.join(";"));
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error("Overflow " + rota + " " + w);
      await page.screenshot({
        path: path.join(out, rota.replaceAll("/", "-") + "-" + w + ".png"),
        fullPage: true,
      });
      if (
        (await page
          .getByRole("navigation", { name: "Menu do gestor" })
          .getByRole("link")
          .count()) !== 7
      )
        throw Error("Menu incompleto");
      if (rota === "turmas/nova") {
        await page
          .getByRole("button", { name: "Adicionar dia", exact: true })
          .click();
        if ((await page.locator(".gestor-dias li").count()) !== 1)
          throw Error("Dia não foi adicionado");
        await page
          .getByRole("button", { name: "Adicionar dia", exact: true })
          .click();
        if ((await page.locator(".gestor-dias li").count()) !== 1)
          throw Error("Dia duplicado");
        await page.getByRole("button", { name: /Remover Segunda/ }).click();
      }
      if (rota === "ocorrencias") {
        await page
          .getByRole("button", { name: "☷ Filtros", exact: true })
          .click();
        await page.getByText("Desde", { exact: true }).waitFor();
      }
      if (rota === "relatorios") {
        const waiting = page.waitForEvent("download");
        await page.getByRole("button", { name: /Gerar relatório/ }).click();
        if (!(await waiting).suggestedFilename().endsWith(".csv"))
          throw Error("Exportação falhou");
      }
      console.log(rota + " " + w + "px: OK");
    }
  }
  // Conferir navegação real do menu e dos botões principais.
  await page.goto(base + "/aqv/inicio");
  await page
    .getByRole("navigation", { name: "Menu do gestor" })
    .getByRole("link", { name: "Turmas", exact: true })
    .click();
  await page.waitForURL("**/aqv/turmas");
  await page.getByRole("link", { name: "＋ Nova turma", exact: true }).click();
  await page.waitForURL("**/aqv/turmas/nova");
  await page.getByRole("link", { name: "Cancelar", exact: true }).click();
  await page.waitForURL("**/aqv/turmas");
  if (errors.length) throw Error(errors.join("\n"));
  console.log(
    "Gestor: 16 capturas, navegação, agenda e exportação conferidos.",
  );
} finally {
  await browser.close();
}
