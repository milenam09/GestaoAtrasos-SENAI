import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Formulario, Campo, Acao } from "../shared/UI.jsx";
import { ModalAluno } from "../aluno/Visual.jsx";
import { Header, Badge, Paginacao, Busca, Ver } from "./UI.jsx";
import { enviar } from "../../services/api.js";
function DetalheOS({ id, fechar, atualizar }) {
  const q = useConsulta(`/ordens-servico/${id}`, true);
  return (
    <ModalAluno titulo="Detalhes do acolhimento" fechar={fechar}>
      <button autoFocus onClick={fechar}>
        Fechar ×
      </button>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <h2>OS-{String(id).padStart(5, "0")}</h2>
            <Badge valor={d?.ordem?.status} />
            <p>{d?.ordem?.motivo}</p>
            <h3>Retorno da AQV</h3>
            <p>
              {d?.ordem?.retornoProfessor ||
                "Aguardando retorno formal da equipe."}
            </p>
            {Array.isArray(d?.historico) &&
              d.historico.map((h) => (
                <article key={h.id}>
                  <p>{h.retornoCompartilhado}</p>
                </article>
              ))}
            {d?.ordem?.status === "Concluída" &&
              !d.ordem.cienciaProfessorEm && (
                <Acao
                  executar={() => enviar(`/ordens-servico/${id}/ciencia`, {})}
                  concluido={() => {
                    q.atualizar();
                    atualizar();
                  }}
                >
                  Confirmar ciência do parecer
                </Acao>
              )}
            {d?.ordem?.cienciaProfessorEm && (
              <p>
                Ciência registrada em{" "}
                {new Date(d.ordem.cienciaProfessorEm).toLocaleString("pt-BR")}.
              </p>
            )}
          </>
        )}
      </Consulta>
    </ModalAluno>
  );
}
export default function AcolhimentosProfessor() {
  const [pagina, setPagina] = useState(1);
  const [buscar, setBuscar] = useState("");
  const [turma, setTurma] = useState("");
  const [status, setStatus] = useState("");
  const [id, setId] = useState(null);
  const [nova, setNova] = useState(false);
  const turmas = useConsulta("/turmas");
  const matriculas = useConsulta("/matriculas");
  const q = useConsulta(
    `/professor/acolhimentos?pagina=${pagina}&buscar=${encodeURIComponent(buscar)}${turma ? "&turmaId=" + turma : ""}${status ? "&status=" + encodeURIComponent(status) : ""}`,
    true,
  );
  return (
    <>
      <Header
        titulo="Acolhimentos"
        subtitulo="Acompanhe as ocorrências encaminhadas para AQV"
      />
      <div className="professor-filtros">
        <Busca
          valor={buscar}
          mudar={(v) => {
            setBuscar(v);
            setPagina(1);
          }}
          placeholder="Buscar por aluno, turma ou motivo..."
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
          {["Aberta", "Em atendimento", "Aguardando família", "Concluída"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
        <button onClick={() => setNova(true)}>+ Nova OS</button>
      </div>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <div className="professor-tabela-profunda">
              <Tabela
                colunas={[
                  "NºOS",
                  "Aluno",
                  "Turmas",
                  "Motivo",
                  "Prioridade",
                  "Status",
                  "Ações",
                ]}
                itens={d?.items}
                linha={(o) => (
                  <tr key={o.id}>
                    <td>OS-{String(o.id).padStart(5, "0")}</td>
                    <td>{o.aluno}</td>
                    <td>{o.turma}</td>
                    <td>{o.motivo}</td>
                    <td>
                      <Badge valor={o.prioridade || "Não definida"} />
                    </td>
                    <td>
                      <Badge valor={o.status} />
                    </td>
                    <td>
                      <div className="professor-acoes-celula">
                        <Ver executar={() => setId(o.id)} />
                        <details className="professor-opcoes">
                          <summary aria-label="Mais opções">⋮</summary>
                          <button onClick={() => setId(o.id)}>
                            Ver atendimento
                          </button>
                        </details>
                      </div>
                    </td>
                  </tr>
                )}
              />
            </div>
            <Paginacao dados={d} mudar={setPagina} />
          </>
        )}
      </Consulta>
      {id && (
        <DetalheOS id={id} fechar={() => setId(null)} atualizar={q.atualizar} />
      )}{" "}
      {nova && (
        <ModalAluno
          titulo="Nova Ordem de Serviço"
          fechar={() => setNova(false)}
        >
          <button autoFocus onClick={() => setNova(false)}>
            Fechar ×
          </button>
          <h2>Nova Ordem de Serviço</h2>
          <Consulta consulta={matriculas}>
            {(m) => (
              <Formulario
                texto="Encaminhar para AQV"
                salvar={async (f) => {
                  const o = await enviar("/ordens-servico", {
                    matriculaId: Number(f.get("matricula")),
                    motivo: f.get("motivo"),
                  });
                  setNova(false);
                  setId(o.id);
                  q.atualizar();
                }}
              >
                <Campo titulo="Aluno e turma">
                  <select name="matricula" required>
                    <option value="">Selecione</option>
                    {Array.isArray(m) &&
                      m
                        .filter((x) => !x.fim)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.aluno} · {x.turma}
                          </option>
                        ))}
                  </select>
                </Campo>
                <Campo titulo="Motivo" name="motivo" maxLength={500} required />
              </Formulario>
            )}
          </Consulta>
        </ModalAluno>
      )}
    </>
  );
}
