import { MenuIcon } from "../shared/MenuIcon.jsx";
import { useMenuAtivo } from "../shared/useMenuAtivo.js";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { Icon } from "../aluno/Visual.jsx";
import logo from "../../assets/senai-menu.png";
import "../aluno/aluno.css";
import "./professor.css";
import "../aluno/menu.css";
import "./professor-padrao.css";
export default function ProfessorLayout() {
  const { usuario, sair } = useAuth();
  const menu = useMenuAtivo();
  const links = [
    ["inicio", "Início", "inicio"],
    ["ocorrencias", "Acolhimentos", "arquivo"],
    ["turmas", "Minhas Turmas", "turma"],
    ["alunos", "Alunos", "formacao"],
    ["relatorios", "Relatórios", "ocorrencias"],
    ["perfil", "Perfil", "usuario"],
  ];
  return (
    <div className="aluno-layout professor-layout professor-padrao portal-menu-layout">
      <aside className="aluno-sidebar">
        <NavLink to="/professor/inicio" className="aluno-marca">
          <img src={logo} alt="SENAI" width="120" height="31" />
        </NavLink>
        <div className="aluno-identidade">
          <span className="aluno-avatar">
            <Icon nome="usuario" size={36} />
          </span>
          <div>
            {usuario.nome}
            <small>Professor</small>
          </div>
        </div>
        <nav ref={menu} aria-label="Menu do professor">
          {links.map(([rota, titulo, icone]) => (
            <NavLink key={rota} to={`/professor/${rota}`} end>
              <MenuIcon nome={icone} />
              <span>{titulo}</span>
            </NavLink>
          ))}
        </nav>
        <button className="aluno-sair" onClick={sair}>
          <MenuIcon nome="sair" />
          <span>Sair</span>
        </button>
      </aside>
      <main className="aluno-area professor-area">
        <Outlet />
      </main>
    </div>
  );
}
export function ProfIcon({ nome, size = 34 }) {
  if (nome === "turma")
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M8 3h13v15H11M15 18v3M12 21h7" />
        <circle cx="5" cy="11" r="3" fill="currentColor" />
        <path d="M1 22v-5c0-4 8-4 8 0v5Z" fill="currentColor" />
      </svg>
    );
  if (nome === "alunos")
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="6" r="3" />
        <path d="M6 21v-4c0-6 12-6 12 0v4ZM4 4a3 3 0 0 0 0 6M20 4a3 3 0 0 1 0 6M4 13c-3 1-3 4-3 7M20 13c3 1 3 4 3 7" />
      </svg>
    );
  return <Icon nome={nome} size={size} />;
}
