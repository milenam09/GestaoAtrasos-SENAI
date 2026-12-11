import { Navigate, useNavigate } from "react-router-dom";
import { useAuth, inicioPerfil } from "./useAuth.js";
import { Campo, CampoSenha, Formulario } from "../shared/UI.jsx";

import logo from "../../assets/logosenai.jpg";
export default function Login() {
  const auth = useAuth();
  const navigate = useNavigate();
  if (auth.carregando) return <p>Validando sessão…</p>;
  if (auth.usuario)
    return (
      <Navigate to={`${inicioPerfil(auth.usuario.perfil)}/inicio`} replace />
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
            navigate(`${inicioPerfil(u.perfil)}/inicio`, { replace: true });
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
        <div className="login-demonstracao">
          <p>Explorar com dados fictícios</p>
          <div>
            {[["Aluno", "Aluno"], ["Professor", "Professor"], ["Coordenação", "Gestor"]].map(([perfil, rotulo]) => <button key={perfil} type="button" onClick={() => {
              const u = auth.demonstrar(perfil);
              navigate(`${inicioPerfil(u.perfil)}/inicio`, { replace: true });
            }}>{rotulo}</button>)}
          </div>
        </div>
      </section>
    </main>
  );
}
