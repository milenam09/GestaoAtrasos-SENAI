import "../shared/listas-portal.css";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela } from "../shared/UI.jsx";
import { ModalAluno, Icon } from "../aluno/Visual.jsx";
import { Header, Busca, Badge, Avatar, Ver, Paginacao } from "./UI.jsx";
export default function AlunosProfessor({
  endpoint = "/professor/alunos",
}) {
  const { usuario } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const navigate = useNavigate();
  const params = useParams();
  const [search] = useSearchParams();
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState("");
  const [turma, setTurma] = useState(params.turmaId || "");
  const [status, setStatus] = useState("");
  const ordem = "ocorrencias";
  const [detalhe, setDetalhe] = useState(null);
  const turmas = useConsulta("/turmas");
  const q = useConsulta(
    `${endpoint}?pagina=${pagina}&buscar=${encodeURIComponent(buscar)}&ordem=${ordem}${turma ? "&turmaId=" + turma : ""}${status ? "&status=" + encodeURIComponent(status) : ""}${search.get("alunoId") ? "&alunoId=" + search.get("alunoId") : ""}`,
    true,
  );
  return (
    <div className="portal-listas">
      <Header
        titulo="Alunos"
        subtitulo="Consulte os alunos das suas turmas e acompanhe o histórico de ocorrências."
      />
      <div className="professor-filtros">
        <Busca
          valor={buscar}
          mudar={(v) => {
            setBuscar(v);
            setPagina(1);
          }}
          placeholder="Buscar por aluno"
        />
        <select
          aria-label="Filtrar turma"
          value={turma}
          onChange={(e) => {
            setTurma(e.target.value);
            setPagina(1);
          }}
        >
          <option value="">Todas as turmas</option>
          {Array.isArray(turmas.dados) &&
            turmas.dados.map((t) => (
              <option key={t.idTurma} value={t.idTurma}>
                {t.sigla}
              </option>
            ))}
        </select>
        <select
          aria-label="Filtrar status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPagina(1);
          }}
        >
          <option value="">Todos os status</option>
          {[
            "Sem ocorrências",
            "Aberta",
            "Em atendimento",
            "Aguardando família",
            "Concluída",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          onClick={() => navigate(base + "/alunos/ranking")}
        >
          <Icon nome="turma" size={19} />
          Filtros
        </button>
      </div>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <div className="professor-tabela-alunos">
              <Tabela
                colunas={["Nome", "Turmas", "Ocorrências", "Último Atraso", "Status", "Ações"]}
                itens={d?.items}
                linha={(a) => (
                  <tr key={a.matriculaId}>
                    <td>
                      <span className="professor-aluno-nome">
                        <Avatar nome={a.nome} />
                        {a.nome}
                      </span>
                    </td>
                    <td>{a.turma}</td>
                        <td>{a.ocorrencias}</td>
                        <td>
                          {a.ultimoAtraso
                            ? new Date(
                                a.ultimoAtraso + "T12:00:00",
                              ).toLocaleDateString("pt-BR")
                            : "—"}
                        </td>
                    <td>
                      <Badge valor={a.status} />
                    </td>
                    <td>
                      <Ver executar={() => setDetalhe(a)} />
                    </td>
                  </tr>
                )}
              />
            </div>
            <Paginacao dados={d} mudar={setPagina} />
          </>
        )}
      </Consulta>
      {detalhe && (
        <ModalAluno titulo="Detalhes do aluno" fechar={() => setDetalhe(null)}>
          <button autoFocus onClick={() => setDetalhe(null)}>
            Fechar ×
          </button>
          <h2>{detalhe.nome}</h2>
          <p>Turma: {detalhe.turma}</p>
          <p>Ocorrências ativas: {detalhe.ocorrencias}</p>
          <p>
            Frequência:{" "}
            {detalhe.totalRegistros
              ? Math.round((detalhe.presencas * 100) / detalhe.totalRegistros) +
                "%"
              : "Sem registros"}
          </p>
          <Badge valor={detalhe.status} />
          <p>
            <Link to={base + "/ocorrencias"}>Consultar acolhimentos</Link>
          </p>
          <Link className="professor-botao-pill" to={base + "/presencas"}>
            Consultar frequência e liberação
          </Link>
        </ModalAluno>
      )}
    </div>
  );
}

