import { createContext, useContext } from "react";
export const Context = createContext(null);
export const inicioPerfil = (p) =>
  ({
    Aluno: "/aluno",
    Professor: "/professor",
    AQV: "/aqv",
    Coordenação: "/coordenacao",
    Administrador: "/admin",
  })[p] || "/login";
export function useAuth() {
  return useContext(Context);
}
