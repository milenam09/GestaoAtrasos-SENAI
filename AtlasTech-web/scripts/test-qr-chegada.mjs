import assert from "node:assert/strict";
import { test } from "node:test";
import { conteudoQrChegada, rotaChegada, tokenLido } from "../src/features/aluno/qrChegada.js";

test("QR gerado no computador abre no endereço do celular e preserva o token", () => {
  globalThis.window = { location: { origin: "http://localhost:5173" } };
  const origemCelular = "https://192.168.1.10:5174";
  const token = "qr:Ab-_012";
  const link = new URL(conteudoQrChegada(token, origemCelular));
  assert.equal(link.origin, origemCelular);
  assert.equal(link.pathname, rotaChegada);
  assert.equal(link.search, "");
  assert.equal(tokenLido(link.href, origemCelular), token);
  assert.equal(tokenLido(" " + token + "\n", origemCelular), token);
  assert.equal(tokenLido(link.href.replace(origemCelular, "https://externo.example"), origemCelular), null);
});

test("QR gerado em localhost pode ser lido pelo portal em outro dispositivo", () => {
  const token = "qr:Ab-_012";
  const conteudo = conteudoQrChegada(token, "http://localhost:5173");
  assert.equal(conteudo, token);
  assert.equal(tokenLido(conteudo, "https://192.168.1.10:5174"), token);
});
