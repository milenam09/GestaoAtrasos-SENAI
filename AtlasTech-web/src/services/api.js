const BASE = (import.meta.env?.VITE_API_URL || "/api").replace(/\/+$/, "");
export function tokenAtual() {
  const token = sessionStorage.getItem("atlas-token");
  // Descarta sessões antigas e valores que não podem ser enviados como JWT.
  // A assinatura e a validade continuam sendo verificadas pela API.
  if (token && !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
    sessionStorage.removeItem("atlas-token");
    return null;
  }
  return token;
}
export async function api(path, options = {}) {
  const headers = new Headers(options.headers);
  const token = tokenAtual();
  if (/^\/login(?:\?|$)/i.test(path)) headers.delete("Authorization");
  else if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  const r = await fetch(`${BASE}${path}`, { ...options, headers });
  // Uma consulta antiga não pode encerrar uma sessão que acabou de entrar.
  // Credenciais incorretas no login também não invalidam outra sessão válida.
  if (r.status === 401 && token && token === tokenAtual() && !/^\/login(?:\?|$)/i.test(path)) {
    sessionStorage.removeItem("atlas-token");
    window.dispatchEvent(new Event("atlas-logout"));
  }
  if (!r.ok) {
    const text = await r.text();
    let message = text;
    try {
      const d = JSON.parse(text);
      message =
        d.mensagem ||
        Object.values(d.errors || {})
          .flat()
          .join(" ") ||
        d.title ||
        "Falha na operação.";
    } catch {
      if (text.includes("<html"))
        message = "A API está indisponível. Confira o endereço configurado.";
    }
    throw new Error(message || `Erro HTTP ${r.status}`);
  }
  if (options.download) return r.blob();
  if (r.status === 204) return null;
  const text = await r.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("A API retornou uma resposta inválida.");
  }
}
export const enviar = (path, data, method = "POST") =>
  api(path, { method, body: JSON.stringify(data) });
export function lista(data) {
  if (!Array.isArray(data))
    throw new Error("A lista recebida da API é inválida.");
  return data;
}
