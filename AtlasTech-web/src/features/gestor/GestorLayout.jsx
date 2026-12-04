import { NavLink, Outlet, Link } from "react-router-dom";
import { useState } from "react";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { Icon } from "../aluno/Visual.jsx";
import { MenuIcon } from "../shared/MenuIcon.jsx";
import { useMenuAtivo } from "../shared/useMenuAtivo.js";
import logo from "../../assets/senai-menu.png";
import "../aluno/aluno.css";
import "../professor/professor.css";
import "./gestor.css";
import "../aluno/menu.css";
import "../professor/professor-padrao.css";
import "./gestor-padrao.css";
export default function GestorLayout() {
  const { usuario, sair } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const [ferramentas, setFerramentas] = useState(false);
  const menu = useMenuAtivo();
  const links = [
    ["inicio", "Início", "inicio"],
    ["ocorrencias", "Acolhimentos", "arquivo"],
    ["turmas", "Turmas", "grupos"],
    ["alunos", "Alunos", "graduacao"],
    ["relatorios", "Relatórios", "relatorios"],
    ["qrcode", "Gerar QR Code", "qrcode"],
    ["perfil", "Perfil", "usuario"],
  ];
  return (
    <div className="aluno-layout professor-layout gestor-layout professor-padrao portal-menu-layout">
      <aside className="aluno-sidebar">
        <NavLink to={base + "/inicio"} className="aluno-marca">
          <img src={logo} alt="SENAI" width="120" height="31" />
        </NavLink>
        <div className="aluno-identidade">
          <span className="aluno-avatar">
            <Icon nome="usuario" size={36} />
          </span>
          <div>
            {usuario.nome}
            <small>Gestor</small>
          </div>
        </div>
        <nav ref={menu} aria-label="Menu do gestor">
          {links.map(([rota, titulo, icone]) => (
            <NavLink
              key={rota}
              to={base + "/" + rota}
              end={rota === "inicio" || rota === "perfil"}
              className={rota === "qrcode" ? "gestor-menu-qrcode" : undefined}
            >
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
      <main className="aluno-area professor-area gestor-area">
        <div className="gestor-utilitarios">
          <button
            className="gestor-ferramentas"
            aria-expanded={ferramentas}
            onClick={() => setFerramentas(!ferramentas)}
            aria-label="Abrir ferramentas da gestão"
          >
            <svg
              width="20"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4ZM10 21h4" />
            </svg>
          </button>
          {ferramentas && (
            <nav aria-label="Ferramentas da gestão">
              {[
                ["aulas", "Agenda e frequência"],
                ["presencas", "Liberação dos alunos"],
                ["documentos", "Justificativas e atestados"],
                ...(usuario.perfil === "Administrador"
                  ? [["usuarios", "Usuários"]]
                  : []),
              ].map(([r, t]) => (
                <Link
                  key={r}
                  to={base + "/" + r}
                  onClick={() => setFerramentas(false)}
                >
                  {t}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <Outlet />
      </main>
    </div>
  );
}
