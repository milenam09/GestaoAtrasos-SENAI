import { Context, useAuth, inicioPerfil } from "./useAuth.js";
import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { rotaChegada } from "../aluno/qrChegada.js";
import { api, enviar, tokenAtual } from "../../services/api.js";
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
    if (!usuario) return undefined;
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
  return (
    <Context.Provider value={{ usuario, carregando, entrar, sair }}>
      {children}
    </Context.Provider>
  );
}
export function ProtectedRoute({ perfis }) {
  const { usuario, carregando } = useAuth();
  const { pathname, hash } = useLocation();
  if (carregando) return <p role="status">Validando sessão…</p>;
  if (!usuario) {
    const state = pathname === rotaChegada && hash ? { qrChegada: hash } : null;
    return <Navigate to="/login" replace state={state} />;
  }
  if (!perfis.includes(usuario.perfil))
    return <Navigate to={`${inicioPerfil(usuario.perfil)}/inicio`} replace />;
  return <Outlet />;
}
