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
const out = path.resolve("TestResults/professor");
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
  await page.waitForURL("**/professor/inicio");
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
      "relatorios",
      "perfil",
    ]) {
      await page.goto(base + "/professor/" + rota);
      await page.waitForTimeout(800);
      await page.waitForFunction(
        () =>
          ![...document.querySelectorAll("[role=status]")].some(
            (e) => e.textContent.trim() === "Carregando…",
          ),
      );
      await page.evaluate(() => document.fonts.ready);
      const alert = await page.locator('[role="alert"]').allTextContents();
      if (alert.length) throw new Error(rota + ": " + alert.join(";"));
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      if (overflow) throw new Error("Overflow " + rota + " " + w);
      await page.screenshot({
        path: path.join(out, `${rota}-${w}.png`),
        fullPage: true,
      });
      console.log(`${rota} ${w}px: OK`);
      if (rota === "alunos") {
        await page
          .getByRole("button", { name: "Filtros", exact: true })
          .click();
        await page.screenshot({
          path: path.join(out, `frequencia-${w}.png`),
          fullPage: true,
        });
      }
      if (rota === "turmas") {
        await page.getByRole("button", { name: /Nova Turma/ }).click();
        await page.getByRole("dialog").waitFor();
        await page.keyboard.press("Escape");
        await page.getByRole("dialog").waitFor({ state: "detached" });
      }
      if (rota === "ocorrencias") {
        await page
          .getByRole("button", { name: "+ Nova OS", exact: true })
          .click();
        await page.getByRole("dialog").waitFor();
        await page.keyboard.press("Escape");
        await page.getByRole("dialog").waitFor({ state: "detached" });
      }
      if (rota === "relatorios") {
        const download = page.waitForEvent("download");
        await page.getByRole("button", { name: /Gerar relatório/ }).click();
        const file = await download;
        if (!file.suggestedFilename().endsWith(".csv"))
          throw new Error("Relatório não gerou CSV.");
      }
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Professor: 14 capturas, diálogos e exportação conferidos.");
} finally {
  await browser.close();
}
