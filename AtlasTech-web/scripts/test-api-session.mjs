import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../src/services/api.js";

test("respostas de autenticação preservam a sessão correta", async (t) => {
  const storage = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  globalThis.window = new EventTarget();
  let logouts = 0;
  window.addEventListener("atlas-logout", () => logouts++);
  const originalFetch = globalThis.fetch;
  try {
    await t.test("consulta antiga não remove o token do novo login", async () => {
      sessionStorage.setItem("atlas-token", "sessao-anterior");
      let concluir;
      globalThis.fetch = () => new Promise((resolve) => { concluir = resolve; });
      const consulta = api("/aluno/resumo").catch((error) => error);
      sessionStorage.setItem("atlas-token", "sessao-nova");
      concluir(new Response(JSON.stringify({ mensagem: "Sessão anterior inválida." }), { status: 401 }));
      await consulta;
      assert.equal(sessionStorage.getItem("atlas-token"), "sessao-nova");
      assert.equal(logouts, 0);
    });
    await t.test("senha inválida no login não encerra uma sessão válida", async () => {
      globalThis.fetch = async () => new Response('"E-mail ou senha inválidos."', { status: 401 });
      await assert.rejects(api("/Login", { method: "POST" }));
      assert.equal(sessionStorage.getItem("atlas-token"), "sessao-nova");
      assert.equal(logouts, 0);
    });
    await t.test("token atual rejeitado encerra a sessão", async () => {
      globalThis.fetch = async () => new Response("{}", { status: 401 });
      await assert.rejects(api("/sessao"));
      assert.equal(sessionStorage.getItem("atlas-token"), null);
      assert.equal(logouts, 1);
    });
  } finally {
    globalThis.fetch = originalFetch;
    delete globalThis.sessionStorage;
    delete globalThis.window;
  }
});
