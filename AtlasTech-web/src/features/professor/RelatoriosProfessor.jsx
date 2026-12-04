import { Link } from "react-router-dom";
import { Icon } from "../aluno/Visual.jsx";
import { Tabela } from "../shared/UI.jsx";
import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { dataHoje } from "../shared/datas.js";
import { Header, Contato } from "./UI.jsx";
const coresProfessor = ["#fb2446", "#ff8b38", "#f5a3b1", "#c8cbd1", "#0c2437"];
function motivosRelatorio(d, gestor) {
  const lista = Array.isArray(d?.motivos) ? d.motivos : [];
  if (gestor) return lista;
  const motivos = lista.slice(0, 4);
  const restantes = (d?.total || 0) - motivos.reduce((s, m) => s + m.total, 0);
  if (restantes > 0) motivos.push({ motivo: "Outros", total: restantes });
  return motivos;
}
function exportar(d, periodo, gestor) {
  const linhas = [
    ["Relatório SENAI 1.34", periodo.inicio, periodo.fim],
    ["Ocorrências", d.total],
    ["Alunos recorrentes", d.recorrentes],
    ["Casos concluídos", d.concluidos],
    ["Tempo médio (horas)", d.tempoMedioHoras ?? "Sem registros"],
    [],
    ["Turma", "Ocorrências"],
    ...(Array.isArray(d.porTurma) ? d.porTurma : []).map((t) => [
      t.turma,
      t.total,
    ]),
    [],
    ["Motivo", "Ocorrências"],
    ...motivosRelatorio(d, gestor).map((m) => [m.motivo, m.total]),
  ];
  const csv =
    "\uFEFF" +
    linhas
      .map((l) =>
        l
          .map((v) => {
            let s = String(v ?? "");
            if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
            return '"' + s.replaceAll('"', '""') + '"';
          })
          .join(";"),
      )
      .join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `relatorio-${periodo.inicio}-${periodo.fim}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function RelatoriosProfessor({
  endpoint = "/professor/relatorios",
  gestor = false,
}) {
  const cores = gestor
    ? ["#003bbb", "#7733ef", "#2372ff", "#ff8b1a", "#f0308e"]
    : coresProfessor;
  const [periodo, setPeriodo] = useState({
    inicio: dataHoje().slice(0, 8) + "01",
    fim: dataHoje(),
  });
  const [preset, setPreset] = useState("mes");
  const q = useConsulta(
    `${endpoint}?inicio=${periodo.inicio}&fim=${periodo.fim}`,
  );
  const consulta = {
    ...q,
    erro:
      q.erro ||
      (!q.carregando &&
      (!q.dados || typeof q.dados !== "object" || Array.isArray(q.dados))
        ? "Não foi possível carregar o relatório. Tente novamente."
        : ""),
  };
  const intervalo = [periodo.inicio, periodo.fim]
    .map((v) =>
      v ? new Date(v + "T12:00:00").toLocaleDateString("pt-BR") : "—",
    )
    .join(" — ");
  function selecionar(v) {
    setPreset(v);
    const fim = dataHoje();
    if (v === "mes") setPeriodo({ inicio: fim.slice(0, 8) + "01", fim });
    if (v === "ano") setPeriodo({ inicio: fim.slice(0, 4) + "-01-01", fim });
    if (v === "30") {
      const date = new Date(fim + "T12:00:00");
      date.setDate(date.getDate() - 29);
      setPeriodo({ inicio: date.toISOString().slice(0, 10), fim });
    }
  }
  return (
    <>
      <div className="professor-relatorio-topo">
        <Header
          titulo="Relatórios"
          subtitulo="Acompanhe os indicadores e gere relatórios dos seus alunos."
        />
        <div className="professor-relatorio-toolbar">
          {gestor ? (
            <select
              aria-label="Período do relatório"
              value={preset}
              onChange={(e) => selecionar(e.target.value)}
            >
              <option value="mes">Este mês</option>
              <option value="30">Últimos 30 dias</option>
              <option value="ano">Este ano</option>
              <option value="custom">Selecionar período</option>
            </select>
          ) : (
            <label className="professor-relatorio-periodo">
              <Icon nome="calendario" size={21} />
              <select
                aria-label="Período do relatório"
                value={preset}
                onChange={(e) => selecionar(e.target.value)}
              >
                <option value="mes">Este mês</option>
                <option value="30">Últimos 30 dias</option>
                <option value="ano">Este ano</option>
                <option value="custom">Selecionar período</option>
              </select>
              <span className="professor-intervalo">{intervalo}</span>
            </label>
          )}
          <button
            disabled={q.carregando || !q.dados || Boolean(consulta.erro)}
            title="Baixar relatório em CSV"
            onClick={() => exportar(q.dados, periodo, gestor)}
          >
            <svg
              width="20"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2v13M7 10l5 5 5-5M3 16v6h18v-6" />
            </svg>
            Gerar relatório
          </button>
        </div>
      </div>
      {preset === "custom" && (
        <div className="professor-frequencia-controles">
          <label>
            Início
            <input
              type="date"
              value={periodo.inicio}
              onChange={(e) =>
                setPeriodo({ ...periodo, inicio: e.target.value })
              }
            />
          </label>
          <label>
            Fim
            <input
              type="date"
              value={periodo.fim}
              onChange={(e) => setPeriodo({ ...periodo, fim: e.target.value })}
            />
          </label>
        </div>
      )}
      <Consulta consulta={consulta}>
        {(d) => {
          const motivos = motivosRelatorio(d, gestor);
          const totalMotivos = motivos.reduce((s, m) => s + m.total, 0);
          let cursor = 0;
          const gradiente = motivos
            .map((m, i) => {
              const inicio = cursor;
              cursor += totalMotivos ? (m.total / totalMotivos) * 100 : 0;
              return `${cores[i % cores.length]} ${inicio}% ${cursor}%`;
            })
            .join(",");
          const turmas = Array.isArray(d?.porTurma) ? d.porTurma : [];
          const max = Math.max(1, ...turmas.map((t) => t.total));
          return (
            <>
              <div className="professor-cards professor-relatorio-cards">
                {[
                  [
                    gestor
                      ? "Total de ocorrências"
                      : "Tempo médio de atendimento",
                    gestor ? (d?.total ?? 0) : (d?.tempoMedioHoras ?? "—"),
                    gestor ? "no período" : "horas",
                  ],
                  ["Alunos recorrentes", d?.recorrentes ?? 0, "no período"],
                  ["Casos concluídos", d?.concluidos ?? 0, "no período"],
                  [
                    "Tempo médio de conclusão",
                    d?.tempoMedioDias ?? "—",
                    "dias",
                  ],
                ].map(([t, v, u], i) => (
                  <article className="professor-indicador" key={t}>
                    <h3>
                      {!gestor && (
                        <Icon
                          nome={["relogio", "turma", "check", "calendario"][i]}
                          size={28}
                        />
                      )}
                      <span>{t}</span>
                    </h3>
                    <strong>{v}</strong>
                    <p>{u}</p>
                  </article>
                ))}
              </div>
              <p className="professor-relatorio-status">
                {d?.total ? "Atualizado" : "Sem registros"}
              </p>
              <div className="professor-graficos">
                <section className="professor-quadro">
                  <header>
                    <h2>Ocorrências por turmas</h2>
                    {!gestor && (
                      <Link to="/professor/turmas">
                        Ver mais <Icon nome="seta" size={18} />
                      </Link>
                    )}
                  </header>
                  {turmas.length ? (
                    <div
                      className="professor-barras"
                      role="img"
                      aria-label={turmas
                        .map((t) => `${t.turma}: ${t.total}`)
                        .join("; ")}
                    >
                      {turmas.map((t, i) => (
                        <div key={t.turma}>
                          <strong>{t.total}</strong>
                          <i
                            style={{
                              height:
                                Math.max(
                                  8,
                                  (t.total / max) * (gestor ? 200 : 150),
                                ) + "px",
                              background: [
                                "#b97377",
                                "#b8555c",
                                "#ee0011",
                                "#ff5f6d",
                              ][i % 4],
                            }}
                          />
                          <span title={t.turma}>{t.turma}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="professor-vazio">
                      Nenhuma ocorrência no período selecionado.
                    </p>
                  )}
                </section>
                <section className="professor-quadro">
                  <header>
                    <h2>Motivos das ocorrências</h2>
                    {!gestor && (
                      <Link to="/professor/ocorrencias">
                        Ver mais <Icon nome="seta" size={18} />
                      </Link>
                    )}
                  </header>
                  <div className="professor-donut-area">
                    <div
                      className="professor-donut"
                      role="img"
                      aria-label={
                        motivos
                          .map((m) => `${m.motivo}: ${m.total}`)
                          .join("; ") || "Sem registros"
                      }
                      style={{
                        background: totalMotivos
                          ? `conic-gradient(${gradiente})`
                          : "#e8edf1",
                      }}
                    >
                      <div>
                        <strong>{d?.total ?? 0}</strong>
                        <small>total</small>
                      </div>
                    </div>
                    <ul>
                      {motivos.length ? (
                        motivos.map((m, i) => (
                          <li key={m.motivo}>
                            <i
                              style={{ background: cores[i % cores.length] }}
                            />
                            <span>{m.motivo}</span>
                            <b>
                              {totalMotivos
                                ? Math.round((m.total / totalMotivos) * 100)
                                : 0}
                              %
                            </b>
                          </li>
                        ))
                      ) : (
                        <li>Sem motivos registrados.</li>
                      )}
                    </ul>
                  </div>
                </section>
              </div>
              {gestor ? (
                <section className="gestor-ranking">
                  <header><h2>Alunos com mais ocorrências</h2><Link to="../alunos/ranking">Ver todos →</Link></header>
                  <Tabela
                    colunas={[
                      "Posição",
                      "Aluno",
                      "Turma",
                      "Total de ocorrências",
                    ]}
                    itens={d.ranking || []}
                    linha={(a, i) => (
                      <tr key={a.id + "-" + a.turma}>
                        <td>{i + 1}</td>
                        <td>{a.nome}</td>
                        <td>{a.turma}</td>
                        <td>{a.total}</td>
                      </tr>
                    )}
                  />
                </section>
              ) : (
                <Contato />
              )}
            </>
          );
        }}
      </Consulta>
    </>
  );
}
