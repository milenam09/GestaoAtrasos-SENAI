import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela } from "../shared/UI.jsx";
import { Cabecalho, Mais, ModalAluno } from "./Visual.jsx";

function SeloOS({ status }) {
  const [rotulo, cor] = {
    Aberta: ["Pendente", "azul"],
    "Em atendimento": ["Em andamento", "vermelho"],
    "Aguardando família": ["Aguardando retorno", "amarelo"],
    Concluída: ["Concluída", "verde"],
  }[status] || [status || "Não informado", "cinza"];
  return (
    <span className={"aluno-selo aluno-selo-os " + cor}>
      <i aria-hidden="true" />
      {rotulo}
    </span>
  );
}
function Detalhe({ id, fechar }) {
  const q = useConsulta("/ordens-servico/" + id);
  const consulta = {
    ...q,
    erro:
      q.erro ||
      (!q.carregando && !q.dados?.ordem
        ? "Não foi possível carregar a ocorrência. Tente novamente."
        : ""),
  };
  return (
    <ModalAluno titulo="Detalhes da ocorrência" fechar={fechar}>
      <button autoFocus onClick={fechar}>
        Fechar detalhes ×
      </button>
      <Consulta consulta={consulta}>
        {(d) => (
          <>
            <h2>OS-{String(d.ordem.id).padStart(5, "0")}</h2>
            <SeloOS status={d.ordem.status} />
            <p>{d.ordem.motivo}</p>
            <h3>Retorno da equipe</h3>
            <p>
              {d.ordem.retornoProfessor ||
                "Aguardando atendimento da equipe AQV."}
            </p>
            {Array.isArray(d.historico) &&
              d.historico.map((h) => (
                <article key={h.id}>
                  <p>{h.retornoCompartilhado}</p>
                </article>
              ))}
          </>
        )}
      </Consulta>
    </ModalAluno>
  );
}
const filtros = [
  ["Todas", ""],
  ["Pendentes", "Aberta"],
  ["Em andamento", "Em atendimento"],
  ["Aguardando retorno", "Aguardando família"],
  ["Concluídas", "Concluída"],
];

export default function OcorrenciasAluno() {
  const [pagina, setPagina] = useState(1);
  const [filtro, setFiltro] = useState("");
  const [historico, setHistorico] = useState(false);
  const [id, setId] = useState(null);
  const q = useConsulta(
    "/ordens-servico?" + new URLSearchParams({ pagina, status: filtro }),
    true,
  );
  const consulta = {
    ...q,
    erro:
      q.erro ||
      (!q.carregando && !Array.isArray(q.dados?.items)
        ? "Não foi possível carregar as ocorrências. Tente novamente."
        : ""),
  };
  return (
    <div className="aluno-tela-padrao aluno-ocorrencias-padrao">
      <Cabecalho
        titulo="Minhas ocorrências"
        subtitulo="Consulte suas ocorrências registradas."
      />
      <section className="aluno-tela-cartao">
        <div
          className="aluno-abas-ocorrencias"
          role="group"
          aria-label="Filtrar ocorrências"
        >
          {filtros.map(([rotulo, valor]) => (
            <button
              key={rotulo}
              aria-pressed={filtro === valor}
              className={filtro === valor ? "selecionado" : ""}
              onClick={() => {
                setFiltro(valor);
                setPagina(1);
              }}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <Consulta consulta={consulta}>
          {(d) => (
            <>
              <Tabela
                colunas={[
                  "Nº OS",
                  "Data da ocorrência",
                  "Motivo",
                  "Status",
                  "Ações",
                ]}
                itens={historico ? d.items : d.items.slice(0, 5)}
                linha={(o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>OS-{String(o.id).padStart(5, "0")}</strong>
                    </td>
                    <td>
                      {o.abertaEm
                        ? new Date(o.abertaEm).toLocaleDateString("pt-BR", {
                            timeZone: "America/Sao_Paulo",
                          })
                        : "—"}
                    </td>
                    <td>{o.motivo}</td>
                    <td>
                      <SeloOS status={o.status} />
                    </td>
                    <td>
                      <button
                        className="aluno-ver-ocorrencia"
                        onClick={() => setId(o.id)}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          aria-hidden="true"
                        >
                          <circle cx="10" cy="10" r="7" />
                          <path d="m15 15 7 7" />
                        </svg>
                        Ver detalhes
                      </button>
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
                    aria-label="Páginas das ocorrências"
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
      {id && <Detalhe id={id} fechar={() => setId(null)} />}
    </div>
  );
}
