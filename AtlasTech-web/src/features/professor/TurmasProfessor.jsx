import { useState } from "react";
import { Link } from "react-router-dom";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela } from "../shared/UI.jsx";
import { ModalAluno } from "../aluno/Visual.jsx";
import { Header, Busca, Paginacao } from "./UI.jsx";
export default function TurmasProfessor() {
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState("");
  const [turno, setTurno] = useState("");
  const [nova, setNova] = useState(false);
  const q = useConsulta(
    `/professor/turmas?pagina=${pagina}&buscar=${encodeURIComponent(buscar)}&turno=${encodeURIComponent(turno)}`,
    true,
  );
  return (
    <>
      <Header
        titulo="Minhas Turmas"
        subtitulo="Visualize as turmas que você administra e acompanhe o número de alunos e atrasos."
      />
      <div className="professor-filtros professor-filtros-turmas">
        <Busca
          valor={buscar}
          mudar={(v) => {
            setBuscar(v);
            setPagina(1);
          }}
          placeholder="Buscar por turma..."
        />
        <select
          aria-label="Filtrar turno"
          value={turno}
          onChange={(e) => {
            setTurno(e.target.value);
            setPagina(1);
          }}
        >
          <option value="">Todas as turmas</option>
          {["Manhã", "Tarde", "Noite", "Integral"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button onClick={() => setNova(true)}>＋ Nova Turma</button>
      </div>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <div className="professor-tabela-turmas">
              <Tabela
                colunas={[
                  "Turma",
                  "Curso",
                  "Turno",
                  "Total de alunos",
                  "Atrasos hoje",
                  "Ações",
                ]}
                itens={d?.items}
                linha={(t) => (
                  <tr key={t.id}>
                    <td>{t.sigla}</td>
                    <td>{t.curso}</td>
                    <td>{t.turno}</td>
                    <td>{t.totalAlunos}</td>
                    <td>
                      <span
                        className={`professor-contagem ${t.atrasosHoje === 0 ? "sem-atraso" : ""}`}
                      >
                        {t.atrasosHoje}
                      </span>
                    </td>
                    <td>
                      <Link
                        className="professor-botao-pill"
                        to={`/professor/turmas/${t.id}`}
                      >
                        Ver Turma ›
                      </Link>
                    </td>
                  </tr>
                )}
              />
            </div>
            <Paginacao dados={d} mudar={setPagina} />
          </>
        )}
      </Consulta>
      {nova && (
        <ModalAluno titulo="Nova turma" fechar={() => setNova(false)}>
          <button autoFocus onClick={() => setNova(false)}>
            Fechar ×
          </button>
          <h2>Cadastro de nova turma</h2>
          <p>
            O cadastro de turmas e o vínculo de professores são realizados pela
            AQV, Coordenação ou Administração. Solicite o cadastro à equipe
            responsável pela unidade.
          </p>
        </ModalAluno>
      )}
    </>
  );
}
