import { NavLink, Outlet } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import logo from "../../assets/logosenai.jpg";
export default function Layout() {
  const { usuario, sair } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const aluno = usuario.perfil === "Aluno";
  const gestao = ["AQV", "Coordenação", "Administrador"].includes(
    usuario.perfil,
  );
  const links = [
    ["inicio", "Início"],
    ["presencas", aluno ? "Minhas presenças" : "Frequência"],
    ["ocorrencias", "Ordens de Serviço"],
    ["documentos", "Documentos"],
    ["aulas", "Agenda de aulas"],
    ["perfil", "Meu perfil"],
  ];
  if (aluno) links.splice(1, 0, ["registrar-chegada", "Registrar chegada"]);
  if (gestao)
    links.push(
      ["turmas", "Turmas e matrículas"],
      ["qrcode", "QR Code de entrada"],
    );
  if (usuario.perfil === "Administrador") links.push(["usuarios", "Usuários"]);
  return (
    <div className="aplicacao">
      <aside>
        <img className="logo" src={logo} alt="SENAI" />
        <strong>{usuario.nome}</strong>
        <small>{usuario.perfil} · Unidade 1.34</small>
        <nav aria-label="Menu principal">
          {links.map(([p, t]) => (
            <NavLink key={p} to={`${base}/${p}`}>
              {t}
            </NavLink>
          ))}
        </nav>
        <button onClick={sair}>Sair</button>
      </aside>
      <main className="area">
        <Outlet />
      </main>
    </div>
  );
}
