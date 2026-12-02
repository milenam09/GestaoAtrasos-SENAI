import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Formulario, Campo, Acao } from "../shared/UI.jsx";
import { Icon, ModalAluno } from "./Visual.jsx";
import { api } from "../../services/api.js";
import "./atestados.css";

function dataDocumento(valor, comHorario = false) {
  const data = new Date(valor);
  if (!valor || Number.isNaN(data.getTime())) return "—";
  return comHorario
    ? data.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : data.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
function tipoDocumento(doc) {
  const tipo = doc.tipoDocumento || doc.tipo;
  return typeof tipo === "string" && tipo.trim() ? tipo : "Justificativa";
}
function Olho() {
  return (
    <svg
      width="30"
      height="24"
      viewBox="0 0 30 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      aria-hidden="true"
    >
      <path d="M1 12s5-8 14-8 14 8 14 8-5 8-14 8S1 12 1 12Z" />
      <circle cx="15" cy="12" r="4" />
    </svg>
  );
}
function IconeAtestado({ aprovado = false }) {
  return aprovado ? (
    <svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="29" fill="#ed0014" />
      <path
        d="m18 30 8 8 17-18"
        fill="none"
        stroke="white"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg width="52" height="60" viewBox="0 0 52 60" aria-hidden="true">
      <path
        d="M9 4h23l12 13v36a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z"
        fill="currentColor"
      />
      <path d="M31 4v14h13" fill="none" stroke="white" strokeWidth="2.5" />
      <path
        d="M25 28v16M17 36h16"
        fill="none"
        stroke="white"
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function StatusDocumento({ valor }) {
  const cor =
    valor === "Aprovado"
      ? "aprovado"
      : valor === "Recusado"
        ? "recusado"
        : "analise";
  return (
    <span className={"atestados-status " + cor}>
      {valor === "Aprovado" && <i aria-hidden="true" />}
      {valor || "Não informado"}
    </span>
  );
}
function EnviarDocumento({ fechar, concluido }) {
  const presencas = useConsulta("/presencas?pagina=1");
  const [nomeArquivo, setNomeArquivo] = useState("");
  return (
    <ModalAluno titulo="Enviar atestado ou justificativa" fechar={fechar}>
      <button className="atestados-fechar" autoFocus onClick={fechar}>
        Fechar ×
      </button>
      <h2>Enviar atestado ou justificativa</h2>
      <p>Selecione a ocorrência e anexe um PDF, JPG ou PNG de até 5 MB.</p>
      <Consulta consulta={presencas}>
        {(d) => {
          if (!Array.isArray(d?.items))
            return (
              <p role="alert">Não foi possível carregar as ocorrências.</p>
            );
          const ocorrencias = d.items.filter((p) => p.tipo !== "Pontual");
          if (!ocorrencias.length)
            return <p>Nenhuma ocorrência disponível para justificar.</p>;
          return (
            <Formulario
              texto="Enviar para análise"
              salvar={async (f) => {
                const arquivo = f.get("arquivo");
                if (!arquivo?.size || arquivo.size > 5 * 1024 * 1024)
                  throw new Error("Selecione um arquivo de até 5 MB.");
                if (
                  !["application/pdf", "image/jpeg", "image/png"].includes(
                    arquivo.type,
                  )
                )
                  throw new Error("Selecione um PDF, JPG ou PNG.");
                await api("/documentos", { method: "POST", body: f });
                concluido();
              }}
            >
              <Campo titulo="Ocorrência">
                <select
                  name="presencaId"
                  aria-label="Ocorrência"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    Selecione o registro
                  </option>
                  {ocorrencias.map((p) => (
                    <option key={p.id} value={p.id}>
                      {dataDocumento(p.data + "T12:00:00")} · {p.tipo}
                    </option>
                  ))}
                </select>
              </Campo>
              <label className="aluno-upload">
                <Icon nome="upload" size={42} />
                <strong>Selecione o documento</strong>
                <small>{nomeArquivo || "PDF, JPG ou PNG · até 5 MB"}</small>
                <input
                  name="arquivo"
                  type="file"
                  required
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) =>
                    setNomeArquivo(e.target.files?.[0]?.name || "")
                  }
                />
              </label>
            </Formulario>
          );
        }}
      </Consulta>
    </ModalAluno>
  );
}

export default function DocumentosAluno() {
  const [pagina, setPagina] = useState(1);
  const [historico, setHistorico] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [detalhe, setDetalhe] = useState(null);
  const [mensagem, setMensagem] = useState("");
  const q = useConsulta("/documentos?pagina=" + pagina, true);
  const resumo = useConsulta("/aluno/resumo", true);
  const consulta = {
    ...q,
    erro:
      q.erro ||
      (!q.carregando && !Array.isArray(q.dados)
        ? "Não foi possível carregar os documentos. Tente novamente."
        : ""),
  };
  async function baixar(doc) {
    const blob = await api("/documentos/" + doc.id, { download: true });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.nomeOriginal || "documento";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="aluno-documentos aluno-atestados">
      <header className="atestados-cabecalho aluno-cabecalho-padrao">
        <h1>Atestados e Justificativas</h1>
        <p>Envie atestados e acompanhe o andamento de cada um.</p>
      </header>
      {resumo.carregando ? (
        <div
          className="atestados-indicadores atestados-carregando"
          role="status"
          aria-label="Carregando indicadores"
        >
          {[0, 1, 2].map((n) => (
            <div className="atestados-indicador" key={n}>
              <span>Carregando…</span>
            </div>
          ))}
        </div>
      ) : (
        <Consulta consulta={resumo}>
          {(d) => (
            <section
              className="atestados-indicadores"
              aria-label="Resumo dos documentos"
            >
              <article className="atestados-indicador">
                <IconeAtestado />
                <div>
                  <h2>Total de atestados</h2>
                  <strong className="atestados-total">
                    {d?.documentosEnviadosMes ?? "—"}
                  </strong>
                  <p>Neste mês</p>
                </div>
              </article>
              <article className="atestados-indicador">
                <Icon nome="relogio" size={56} />
                <div>
                  <h2>Em análise</h2>
                  <strong>{d?.documentosEmAnalise ?? "—"}</strong>
                </div>
              </article>
              <article className="atestados-indicador">
                <IconeAtestado aprovado />
                <div>
                  <h2>Aprovados</h2>
                  <strong>{d?.documentosAprovados ?? "—"}</strong>
                </div>
              </article>
            </section>
          )}
        </Consulta>
      )}
      <section
        className="atestados-registros"
        aria-labelledby="atestados-registros-titulo"
      >
        <h2 id="atestados-registros-titulo">
          {historico ? "Histórico de documentos" : "Meus Registros"}
        </h2>
        <Consulta consulta={consulta}>
          {(docs) => {
            const visiveis = historico ? docs : docs.slice(0, 3);
            return (
              <>
                <Tabela
                  colunas={[
                    "Data de envio",
                    "Tipo",
                    "Arquivo",
                    "Status",
                    "Ações",
                  ]}
                  itens={visiveis}
                  linha={(doc) => (
                    <tr key={doc.id}>
                      <td>{dataDocumento(doc.enviadoEm)}</td>
                      <td>{tipoDocumento(doc)}</td>
                      <td
                        className="atestados-arquivo"
                        title={doc.nomeOriginal}
                      >
                        {doc.nomeOriginal || "Documento"}
                      </td>
                      <td>
                        <StatusDocumento valor={doc.status} />
                      </td>
                      <td>
                        <button
                          className="atestados-detalhes"
                          aria-label={
                            "Detalhes de " + (doc.nomeOriginal || "documento")
                          }
                          onClick={() => setDetalhe(doc)}
                        >
                          <Olho />
                          Detalhes
                        </button>
                      </td>
                    </tr>
                  )}
                />
                {!docs.length && (
                  <p className="atestados-vazio">
                    Seus atestados e justificativas aparecerão aqui após o
                    envio.
                  </p>
                )}
                <footer className="atestados-rodape">
                  <button
                    className="atestados-historico"
                    onClick={() => {
                      setHistorico((v) => !v);
                      setPagina(1);
                    }}
                  >
                    {historico ? "Voltar aos recentes" : "Ver todo o histórico"}
                    <Icon nome="seta" size={28} />
                  </button>
                  <button
                    className="atestados-enviar"
                    onClick={() => {
                      setMensagem("");
                      setEnviando(true);
                    }}
                  >
                    <Icon nome="upload" size={20} />
                    Enviar documento
                  </button>
                </footer>
                {historico && (
                  <nav
                    className="atestados-paginacao"
                    aria-label="Páginas do histórico"
                  >
                    <button
                      disabled={pagina === 1}
                      onClick={() => setPagina((p) => p - 1)}
                    >
                      Anterior
                    </button>
                    <span>Página {pagina}</span>
                    <button
                      disabled={docs.length < 50}
                      onClick={() => setPagina((p) => p + 1)}
                    >
                      Próxima
                    </button>
                  </nav>
                )}
              </>
            );
          }}
        </Consulta>
      </section>
      {mensagem && (
        <p role="status" className="atestados-sucesso">
          {mensagem}
        </p>
      )}
      {enviando && (
        <EnviarDocumento
          fechar={() => setEnviando(false)}
          concluido={() => {
            setEnviando(false);
            setPagina(1);
            q.atualizar();
            resumo.atualizar();
            setMensagem("Documento enviado para análise.");
          }}
        />
      )}
      {detalhe && (
        <ModalAluno
          titulo="Detalhes do documento"
          fechar={() => setDetalhe(null)}
        >
          <button
            className="atestados-fechar"
            autoFocus
            onClick={() => setDetalhe(null)}
          >
            Fechar ×
          </button>
          <h2>{detalhe.nomeOriginal || "Documento"}</h2>
          <StatusDocumento valor={detalhe.status} />
          <p>{tipoDocumento(detalhe)}</p>
          <p>Enviado em {dataDocumento(detalhe.enviadoEm, true)}</p>
          <Acao executar={() => baixar(detalhe)}>Baixar documento</Acao>
        </ModalAluno>
      )}
    </div>
  );
}
