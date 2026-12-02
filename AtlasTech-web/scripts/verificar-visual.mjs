import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { chromium } = await import(
  pathToFileURL(path.join(process.env.PLAYWRIGHT_MODULE, "index.mjs"))
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const erros = [];
const page = await browser.newPage({
  viewport: { width: 1440, height: 1024 },
  deviceScaleFactor: 1,
});
page.on("pageerror", (e) => erros.push(e.message));
const root = process.env.ATLAS_VISUAL_URL || "http://127.0.0.1:5175";
const output = path.resolve("TestResults/figma");
fs.mkdirSync(output, { recursive: true });
try {
  await page.goto(root + "/login");
  await page
    .getByLabel("E-mail", { exact: true })
    .fill(process.env.ATLAS_TEST_EMAIL);
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.ATLAS_TEST_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL("**/aluno/inicio");
  const rotas = [
    "inicio",
    "presencas",
    "ocorrencias",
    "documentos",
    "perfil",
    "registrar-chegada",
    "registrar-atraso",
  ];
  for (const rota of rotas) {
    await page.goto(root + "/aluno/" + rota);
    await page.waitForTimeout(1100);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: path.join(output, rota + "-desktop.png"),
      fullPage: true,
    });
    const error = await page.locator('[role="alert"]').allTextContents();
    if (error.length) throw new Error(rota + ": " + error.join("; "));
    console.log("Desktop OK: " + rota);
  }
  await page.setViewportSize({ width: 360, height: 800 });
  for (const rota of rotas) {
    await page.goto(root + "/aluno/" + rota);
    await page.waitForTimeout(500);
    const dimensoes = await page.evaluate(() => ({
      largura: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
    if (dimensoes.largura > dimensoes.viewport)
      throw new Error("Overflow em " + rota + ": " + JSON.stringify(dimensoes));
    await page.screenshot({
      path: path.join(output, rota + "-mobile.png"),
      fullPage: true,
    });
    console.log("Mobile 360px OK: " + rota);
  }
  // Dados sintéticos exclusivamente neste teste de diálogo, sem gravação na API.
  await page.route("**/api/ordens-servico?*", (r) =>
    r.fulfill({
      json: {
        total: 1,
        items: [
          {
            id: 9001,
            abertaEm: "2026-12-02T12:00:00Z",
            status: "Em atendimento",
            motivo: "Cenário de teste visual",
          },
        ],
      },
    }),
  );
  await page.route("**/api/ordens-servico/9001", (r) =>
    r.fulfill({
      json: {
        ordem: {
          id: 9001,
          status: "Em atendimento",
          motivo: "Cenário de teste visual",
        },
        historico: [],
      },
    }),
  );
  await page.goto(root + "/aluno/ocorrencias");
  await page.getByRole("button", { name: "Ver detalhes", exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  console.log("Diálogo: abertura por teclado e Escape conferidos.");
  if (erros.length) throw new Error(erros.join("\n"));
  console.log("14 telas conferidas; sem erros JavaScript.");
} finally {
  await browser.close();
}
