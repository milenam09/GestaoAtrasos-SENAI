export const rotaChegada = "/aluno/registrar-chegada";

const origemConfigurada = import.meta.env?.VITE_QR_ORIGIN;

export function linkChegada(token, origem = origemConfigurada || window.location.origin) {
  const url = new URL(rotaChegada, origem);
  url.hash = new URLSearchParams({ qr: token }).toString();
  return url;
}

export function conteudoQrChegada(token, origem = origemConfigurada || window.location.origin) {
  const url = linkChegada(token, origem);
  // O endereço local do gestor não abre no telefone. O leitor do portal aceita o token.
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return token;
  return url.href;
}

function tokenDeEntrada(valor) {
  return typeof valor === "string" && valor.length <= 400 && /^qr:[A-Za-z0-9_:-]+$/.test(valor)
    ? valor
    : null;
}

export function tokenLido(valor) {
  if (typeof valor !== "string") return null;
  valor = valor.trim();
  if (valor.startsWith("qr:")) return tokenDeEntrada(valor);
  try {
    const url = new URL(valor);
    // Gestor e aluno podem usar endereços diferentes (rede local ou túnel).
    // Só extraímos o token; não abrimos o endereço contido no QR.
    // A API atual valida o hash, a expiração, a revogação e a matrícula.
    if (["https:", "http:"].includes(url.protocol) && url.pathname === rotaChegada) {
      const tokens = new URLSearchParams(url.hash.slice(1)).getAll("qr");
      if (tokens.length === 1) return tokenDeEntrada(tokens[0]);
    }
  } catch {
    return null;
  }
  return null;
}
