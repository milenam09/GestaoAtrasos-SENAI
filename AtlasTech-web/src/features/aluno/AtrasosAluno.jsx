import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela } from "../shared/UI.jsx";
import { Cabecalho, Icon, Status, Mais } from "./Visual.jsx";
import { dataCurta, hora } from "./datas.js";

export default function AtrasosAluno() {
  const [pagina, setPagina] = useState(1);
  const [historico, setHistorico] = useState(false);
  const q = useConsulta("/presencas?tipo=Atraso&pagina=" + pagina, true);
  const resumo = useConsulta("/aluno/resumo", true);
  const lista = {
    ...q,
    erro:
      q.erro ||
      (!q.carregando && !Array.isArray(q.dados?.items)
        ? "Não foi possível carregar os atrasos. Tente novamente."
        : ""),
  };
  const indicadores = {
    ...resumo,
    erro:
      resumo.erro ||
      (!resumo.carregando &&
      (!resumo.dados ||
        typeof resumo.dados !== "object" ||
        Array.isArray(resumo.dados))
        ? "Não foi possível carregar os indicadores. Tente novamente."
        : ""),
  };
  return (
    <div className="aluno-atrasos aluno-tela-padrao">
      <Cabecalho
        titulo="Meus Atrasos"
        subtitulo="Acompanhe seus atrasos e consulte os registros realizados."
      />
      <Consulta consulta={indicadores}>
        {(r) => (
          <section
            className="aluno-resumo-atrasos"
            aria-label="Resumo dos atrasos"
          >
            <article>
              <Icon nome="calendario" />
              <div>
                <h2>Total de atrasos</h2>
                <strong>{r.totalAtrasosMes ?? "—"}</strong>
                <p>Neste mês</p>
              </div>
            </article>
            <article>
              <Icon nome="relogio" />
              <div>
                <h2>Ocorrências acumuladas</h2>
                <strong>{r.pontosAtivos ?? "—"}</strong>
                <p>Limite: {r.limite ?? 3} ocorrências</p>
              </div>
            </article>
            <article>
              <Icon nome="turma" />
              <div>
                <h2>Turma</h2>
                <p className="aluno-turma-resumo">
                  {r.matricula?.turma || "Não vinculada"}
                </p>
                <p>{r.matricula?.curso || "Sem matrícula vigente"}</p>
              </div>
            </article>
            <article>
              <Icon nome="aviso" />
              <div>
                <h2>Status atual</h2>
                <Status valor={r.statusAtual || "Não informado"} />
              </div>
            </article>
          </section>
        )}
      </Consulta>
      <section className="aluno-tela-cartao">
        <h2 className="aluno-tela-titulo">
          {historico ? "Histórico completo de atrasos" : "Histórico de atrasos"}
        </h2>
        <Consulta consulta={lista}>
          {(d) => (
            <>
              <Tabela
                colunas={[
                  "Data",
                  "Horário previsto",
                  "Horário de chegada",
                  "Status",
                ]}
                itens={historico ? d.items : d.items.slice(0, 9)}
                linha={(p) => (
                  <tr key={p.id}>
                    <td>{dataCurta(p.data)}</td>
                    <td>{p.horarioPrevisto?.slice(0, 5) || "—"}</td>
                    <td>{hora(p.chegadaEm)}</td>
                    <td>
                      <span
                        className={
                          "aluno-selo " + (p.justificada ? "verde" : "vermelho")
                        }
                      >
                        {p.justificada ? "Justificado" : "Atrasado"}
                      </span>
                    </td>
                  </tr>
                )}
              />
              <footer className="aluno-historico-acoes">
                <Mais
                  onClick={() => {
                    setHistorico((v) => !v);
                    setPagina(1);
                  }}
                >
                  {historico ? "Voltar aos recentes" : "Ver todo o histórico"}
                </Mais>
                {historico && (
                  <nav
                    className="aluno-paginas-padrao"
                    aria-label="Páginas dos atrasos"
                  >
                    <button
                      disabled={pagina === 1}
                      onClick={() => setPagina((p) => p - 1)}
                    >
                      Anterior
                    </button>
                    <span>Página {pagina}</span>
                    <button
                      disabled={pagina * 50 >= d.total}
                      onClick={() => setPagina((p) => p + 1)}
                    >
                      Próxima
                    </button>
                  </nav>
                )}
              </footer>
            </>
          )}
        </Consulta>
      </section>
    </div>
  );
}
