import { Context, useAuth, inicioPerfil } from "./useAuth.js";
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { api, enviar, tokenAtual } from "../../services/api.js";
import { TOKEN_DEMO, usuarioDemo } from "../../services/demonstracao.js";
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(() => Boolean(tokenAtual()));
  useEffect(() => {
    let ativo = true;
    if (tokenAtual())
      api("/sessao")
        .then((u) => {
          if (ativo) setUsuario(u);
        })
        .catch(() => {})
        .finally(() => {
          if (ativo) setCarregando(false);
        });
    const sair = () => {
      setUsuario(null);
      sessionStorage.removeItem("atlas-token");
    };
    window.addEventListener("atlas-logout", sair);
    return () => {
      ativo = false;
      window.removeEventListener("atlas-logout", sair);
    };
  }, []);
  useEffect(() => {
    if (!usuario || tokenAtual()?.startsWith(TOKEN_DEMO)) return undefined;
    const timer = setInterval(() => {
      try {
        const p = JSON.parse(
          atob(
            tokenAtual().split(".")[1].replace(/-/g, "+").replace(/_/g, "/"),
          ),
        );
        if (p.exp * 1000 <= Date.now())
          window.dispatchEvent(new Event("atlas-logout"));
      } catch {
        window.dispatchEvent(new Event("atlas-logout"));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [usuario]);
  async function entrar(email, senha) {
    const r = await enviar("/Login", { email, senha });
    if (!r?.token) throw new Error("Login sem token válido.");
    sessionStorage.setItem("atlas-token", r.token);
    try {
      const u = await api("/sessao");
      setUsuario(u);
      return u;
    } catch (e) {
      sessionStorage.removeItem("atlas-token");
      throw e;
    }
  }
  function sair() {
    window.dispatchEvent(new Event("atlas-logout"));
  }
  function demonstrar(perfil) {
    const u = usuarioDemo(perfil);
    sessionStorage.setItem("atlas-token", TOKEN_DEMO + perfil);
    setUsuario(u);
    return u;
  }
  return (
    <Context.Provider value={{ usuario, carregando, entrar, sair, demonstrar }}>
      {usuario && tokenAtual()?.startsWith(TOKEN_DEMO) && <aside className="aviso-demonstracao" role="status">Demonstração · Dados fictícios · Registros de teste ficam apenas nesta página até recarregar. <button type="button" onClick={sair}>Sair da demonstração</button></aside>}
      {children}
    </Context.Provider>
  );
}
export function ProtectedRoute({ perfis }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return <p role="status">Validando sessão…</p>;
  if (!usuario) return <Navigate to="/login" replace />;
  if (!perfis.includes(usuario.perfil))
    return <Navigate to={`${inicioPerfil(usuario.perfil)}/inicio`} replace />;
  return <Outlet />;
}
