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

export function tokenLido(valor, origem = origemConfigurada || window.location.origin) {
  valor = valor.trim();
  if (valor.startsWith("qr:")) return valor;
  try {
    const url = new URL(valor);
    const origemDoSistema = url.origin === window.location.origin || url.origin === new URL(origem).origin;
    if (origemDoSistema && url.pathname === rotaChegada)
      return new URLSearchParams(url.hash.slice(1)).get("qr");
  } catch {
    return null;
  }
  return null;
}
