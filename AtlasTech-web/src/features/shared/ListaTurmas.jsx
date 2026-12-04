import "./listas-portal.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela } from "../shared/UI.jsx";
import { Header, Busca, Badge, Paginacao } from "../professor/UI.jsx";
export default function ListaTurmas() {
  const { usuario } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const professor = usuario.perfil === "Professor";
  const [pagina, setPagina] = useState(1),
    [buscar, setBuscar] = useState(""),
    [turno, setTurno] = useState(""),
    [periodo, setPeriodo] = useState("");
  const todas = useConsulta("/turmas");
  const q = useConsulta(
    (professor ? "/professor/turmas?" : "/gestao/turmas?") + new URLSearchParams({ pagina, buscar, turno, periodo }),
    true,
  );
  function filtro(set, v) {
    set(v);
    setPagina(1);
  }
  return (
    <div className="portal-listas">
      <Header
        titulo={professor ? "Minhas turmas" : "Turmas"}
        subtitulo="Consulte suas turmas e acompanhe os alunos."
      />
      <div className="professor-filtros">
        <Busca
          valor={buscar}
          mudar={(v) => filtro(setBuscar, v)}
          placeholder="Buscar por turmas ou cursos"
        />
        <select
          aria-label="Filtrar turno"
          value={turno}
          onChange={(e) => filtro(setTurno, e.target.value)}
        >
          <option value="">Todos os turnos</option>
          {["Manhã", "Tarde", "Noturno", "Integral"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          aria-label="Filtrar período"
          value={periodo}
          onChange={(e) => filtro(setPeriodo, e.target.value)}
        >
          <option value="">Todos os períodos</option>
          {[...new Set((todas.dados || []).map((t) => t.periodo))].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        {!professor && <Link className="gestor-botao" to={base + "/turmas/nova"}>
          ＋ Nova turma
        </Link>}
      </div>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <Tabela
              colunas={[
                "Turma",
                "Curso",
                "Turno",
                "Total de alunos",
                "Atrasos hoje",
                "Ações",
              ]}
              itens={d.items}
              linha={(t) => (
                <tr key={t.id}>
                  <td>
                    <strong>{t.sigla}</strong>
                  </td>
                  <td>{t.curso}</td>
                  <td>{t.turno}</td>
                  <td>{t.totalAlunos}</td>
                  <td>
                    <Badge
                      valor={String(t.atrasosHoje)}
                      tipo={t.atrasosHoje ? "vermelho" : "verde"}
                    />
                  </td>
                  <td>
                    <Link
                      className="gestor-botao gestor-botao-pequeno"
                      to={base + "/turmas/" + t.id}
                    >
                      Ver alunos ›
                    </Link>
                  </td>
                </tr>
              )}
            />
            <Paginacao dados={d} mudar={setPagina} />
          </>
        )}
      </Consulta>
    </div>
  );
}
