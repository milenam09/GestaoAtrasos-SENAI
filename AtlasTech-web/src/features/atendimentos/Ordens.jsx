import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Formulario, Campo, Acao } from "../shared/UI.jsx";
import { dataHora } from "../shared/datas.js";
import { useAuth } from "../auth/useAuth.js";
import { enviar } from "../../services/api.js";
export function Detalhe({ id, atualizar }) {
  const q = useConsulta(`/ordens-servico/${id}`, true);
  const { usuario } = useAuth();
  const aqv = ["AQV", "Coordenação"].includes(usuario.perfil);
  return (
    <Consulta consulta={q}>
      {(d) => {
        const o = d?.ordem;
        if (!o) return <p role="alert">Resposta inválida.</p>;
        const estados = {
          Aberta: ["Em atendimento"],
          "Em atendimento": [
            "Em atendimento",
            "Aguardando família",
            "Concluída",
          ],
          "Aguardando família": [
            "Aguardando família",
            "Em atendimento",
            "Concluída",
          ],
        };
        return (
          <section className="cartao">
            <h2>
              OS #{o.id} · {o.status}
            </h2>
            <p>{o.motivo}</p>
            {o.prioridade && <p>Prioridade: {o.prioridade}</p>}
            {o.tipoOcorrencia && <p>Tipo: {o.tipoOcorrencia}</p>}
            {o.dataOcorrencia && (
              <p>
                Data da ocorrência:{" "}
                {new Date(o.dataOcorrencia + "T12:00:00").toLocaleDateString(
                  "pt-BR",
                )}
              </p>
            )}
            {o.observacoes && (
              <>
                <h3>Observações compartilhadas</h3>
                <p>{o.observacoes}</p>
              </>
            )}
            <h3>Parecer ao professor</h3>
            <p>{o.retornoProfessor || "Aguardando atendimento."}</p>
            {usuario.perfil === "Professor" &&
              o.status === "Concluída" &&
              !o.cienciaProfessorEm && (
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
            <p>
              {o.cienciaProfessorEm &&
                `Ciência registrada em ${dataHora(o.cienciaProfessorEm)}`}
            </p>
            <h3>Histórico compartilhado</h3>
            {Array.isArray(d.historico) &&
              d.historico.map((h) => (
                <article key={h.id}>
                  <p>
                    Atendimento #{h.id} · {dataHora(h.criadoEm)} ·{" "}
                    {h.statusNovo}
                  </p>
                  <p>{h.retornoCompartilhado}</p>
                </article>
              ))}
            {aqv && (
              <>
                <h3>Notas restritas à AQV/Coordenação</h3>
                {Array.isArray(d.notas) &&
                  d.notas.map((n) => (
                    <p key={n.id}>
                      Atendimento #{n.historicoTratativaId}: {n.conteudo}
                    </p>
                  ))}
                {aqv && o.status !== "Concluída" && (
                  <Formulario
                    key={o.versao}
                    texto="Registrar atendimento"
                    salvar={async (f) => {
                      await enviar(`/ordens-servico/${id}/atendimentos`, {
                        status: f.get("status"),
                        retornoProfessor: f.get("retorno"),
                        notaSigilosa: f.get("nota"),
                        versao: o.versao,
                      });
                      q.atualizar();
                      atualizar();
                    }}
                  >
                    <Campo titulo="Próximo status">
                      <select name="status">
                        {(estados[o.status] || []).map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </Campo>
                    <Campo titulo="Retorno compartilhado">
                      <textarea
                        name="retorno"
                        maxLength={2000}
                        defaultValue={o.retornoProfessor}
                      />
                    </Campo>
                    <Campo titulo="Nota sigilosa (não será exibida ao professor ou aluno)">
                      <textarea name="nota" maxLength={4000} />
                    </Campo>
                  </Formulario>
                )}
              </>
            )}
            <h3>Ocorrências vinculadas</h3>
            {Array.isArray(d.presencas) &&
              d.presencas.map((p) => (
                <p key={p.id}>
                  Registro #{p.id}: {p.tipo}
                  {p.justificada ? " · Justificado" : ""}
                </p>
              ))}
          </section>
        );
      }}
    </Consulta>
  );
}
export default function Ordens() {
  const [pagina, setPagina] = useState(1);
  const [id, setId] = useState(null);
  const q = useConsulta(`/ordens-servico?pagina=${pagina}`, true);
  const m = useConsulta("/matriculas");
  const { usuario } = useAuth();
  return (
    <>
      <h1>Ordens de Serviço</h1>
      {usuario.perfil !== "Aluno" && (
        <details>
          <summary>Abrir OS manualmente</summary>
          <Consulta consulta={m}>
            {(d) => (
              <Formulario
                salvar={async (f) => {
                  const o = await enviar("/ordens-servico", {
                    matriculaId: Number(f.get("matricula")),
                    motivo: f.get("motivo"),
                  });
                  setId(o.id);
                  q.atualizar();
                }}
              >
                <Campo titulo="Matrícula">
                  <select name="matricula" required>
                    <option value="">Selecione</option>
                    {Array.isArray(d) &&
                      d
                        .filter((x) => !x.fim)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.aluno} · {x.turma}
                          </option>
                        ))}
                  </select>
                </Campo>
                <Campo titulo="Motivo" name="motivo" required maxLength={500} />
              </Formulario>
            )}
          </Consulta>
        </details>
      )}
      <Consulta consulta={q}>
        {(d) => (
          <>
            <Tabela
              colunas={["OS", "Aluno", "Abertura", "Status", "Ações"]}
              itens={d?.items}
              linha={(o) => (
                <tr key={o.id}>
                  <td>#{o.id}</td>
                  <td>{o.aluno}</td>
                  <td>{dataHora(o.abertaEm)}</td>
                  <td>{o.status}</td>
                  <td>
                    <button onClick={() => setId(o.id)}>Detalhes</button>
                  </td>
                </tr>
              )}
            />
            <div className="acoes">
              <button
                disabled={pagina === 1}
                onClick={() => setPagina((p) => p - 1)}
              >
                Anterior
              </button>
              <span>Página {pagina}</span>
              <button
                disabled={pagina * 50 >= d?.total}
                onClick={() => setPagina((p) => p + 1)}
              >
                Próxima
              </button>
            </div>
          </>
        )}
      </Consulta>
      {id && <Detalhe key={id} id={id} atualizar={q.atualizar} />}
    </>
  );
}
