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
  assert.equal(tokenLido(link.href.replace(rotaChegada, "/outra-pagina")), null);
});

test("leitor extrai o token quando o endereço público muda ou o gestor usa a rede local", () => {
  globalThis.window = { location: { origin: "https://novo-link.trycloudflare.com" } };
  const token = "qr:Ab-_012";
  for (const origem of ["https://antigo-link.trycloudflare.com", "https://172.16.2.1:5174", "http://localhost:5173"]) {
    const url = new URL(rotaChegada, origem);
    url.hash = new URLSearchParams({ qr: token }).toString();
    assert.equal(tokenLido(url.href), token);
    assert.equal(window.location.origin, "https://novo-link.trycloudflare.com");
  }
});

test("leitor recusa conteúdo alheio, tokens malformados e parâmetros ambíguos", () => {
  for (const valor of [null, "", "texto", "qr:", "qr:com espaço", "qr:" + "a".repeat(400),
    "https://escola.example/qualquer#qr=qr%3Aabc",
    "ftp://escola.example/aluno/registrar-chegada#qr=qr%3Aabc",
    "https://escola.example/aluno/registrar-chegada#qr=outro",
    "https://escola.example/aluno/registrar-chegada#qr=qr%3Aabc&qr=qr%3Adef"]) {
    assert.equal(tokenLido(valor), null);
  }
  assert.equal(tokenLido("qr:123:ABC:DEF"), "qr:123:ABC:DEF");
});

test("QR gerado em localhost pode ser lido pelo portal em outro dispositivo", () => {
  const token = "qr:Ab-_012";
  const conteudo = conteudoQrChegada(token, "http://localhost:5173");
  assert.equal(conteudo, token);
  assert.equal(tokenLido(conteudo, "https://192.168.1.10:5174"), token);
});
