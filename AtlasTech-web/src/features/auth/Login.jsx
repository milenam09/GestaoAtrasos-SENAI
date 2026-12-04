import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { rotaChegada } from "../aluno/qrChegada.js";
import { useAuth, inicioPerfil } from "./useAuth.js";
import { Campo, CampoSenha, Formulario } from "../shared/UI.jsx";

import logo from "../../assets/logosenai.jpg";
export default function Login() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const destino = (usuario) =>
    usuario.perfil === "Aluno" && new URLSearchParams(state?.qrChegada?.slice(1)).has("qr")
      ? { pathname: rotaChegada, hash: state.qrChegada }
      : `${inicioPerfil(usuario.perfil)}/inicio`;
  if (auth.carregando) return <p>Validando sessão…</p>;
  if (auth.usuario)
    return (
      <Navigate to={destino(auth.usuario)} replace />
    );
  return (
    <main className="login-real">
      <section className="cartao">
        <img className="logo" src={logo} alt="SENAI" />
        <h1>Gestão de Atrasos e AQV</h1>
        <p>Unidade 1.34 · Acesso institucional</p>
        <Formulario
          texto="Entrar"
          salvar={async (f) => {
            const u = await auth.entrar(f.get("email"), f.get("senha"));
            navigate(destino(u), { replace: true });
          }}
        >
          <Campo
            titulo="E-mail"
            name="email"
            type="email"
            required
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <CampoSenha
            titulo="Senha"
            name="senha"
            required
            autoComplete="current-password"
          />
        </Formulario>
      </section>
    </main>
  );
}
