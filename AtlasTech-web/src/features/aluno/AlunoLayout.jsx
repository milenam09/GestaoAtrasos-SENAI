import { MenuIcon } from "../shared/MenuIcon.jsx";
import { useMenuAtivo } from "../shared/useMenuAtivo.js";
import logoSenai from "../../assets/senai-menu.png";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { Icon } from "./Visual.jsx";
import "./aluno.css";
import "./telas.css";
import "./menu.css";
import FluxoAtrasoProvider from "./FluxoAtrasoProvider.jsx";
export default function AlunoLayout() {
  const { usuario, sair } = useAuth();
  const menu = useMenuAtivo();
  const links = [
    ["inicio", "Início", "inicio"],
    ["registrar-chegada", "Registrar atraso", "qr"],
    ["presencas", "Meus Atrasos", "relogio"],
    ["ocorrencias", "Ocorrências", "ocorrencias"],
    ["documentos", "Atestados", "calendario"],
    ["perfil", "Perfil", "usuario"],
  ];
  return (
    <div className="aluno-layout portal-menu-layout">
      <aside className="aluno-sidebar">
        <NavLink to="/aluno/inicio" className="aluno-marca">
          <img src={logoSenai} alt="SENAI" width="120" height="31" />
        </NavLink>
        <div className="aluno-identidade">
          <span className="aluno-avatar">
            <Icon nome="usuario" size={36} />
          </span>
          <div>
            {usuario.nome}
            <small>Aluno</small>
          </div>
        </div>
        <nav ref={menu} aria-label="Menu do aluno">
          {links.map(([rota, titulo, icone]) => (
            <NavLink key={rota} to={`/aluno/${rota}`} end>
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
      <main className="aluno-area">
        <FluxoAtrasoProvider>
          <Outlet />
        </FluxoAtrasoProvider>
      </main>
    </div>
  );
}
