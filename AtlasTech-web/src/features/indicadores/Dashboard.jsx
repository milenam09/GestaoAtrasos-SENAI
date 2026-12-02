import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Campo } from "../shared/UI.jsx";
import { dataHoje } from "../shared/datas.js";
import { useAuth } from "../auth/useAuth.js";
function PontosAluno({ id }) {
  const q = useConsulta(`/pontos/${id}`, true);
  return (
    <Consulta consulta={q}>
      {(d) => (
        <section className="cartao">
          <h2>{d?.ativos ?? 0} pontos ativos</h2>
          <p>
            Uma OS é aberta a cada ciclo de {d?.limite} ocorrências. Atrasos e
            faltas justificados são descontados.
          </p>
        </section>
      )}
    </Consulta>
  );
}
export default function Dashboard() {
  const { usuario } = useAuth();
  const [periodo, setPeriodo] = useState({
    inicio: dataHoje().slice(0, 8) + "01",
    fim: dataHoje(),
  });
  return (
    <>
      <h1>Olá, {usuario.nome}</h1>
      <p>Gestão de Atrasos e Tratativas de Engajamento · Unidade 1.34</p>
      {usuario.perfil === "Aluno" ? (
        <PontosAluno id={usuario.idUsuario} />
      ) : (
        <>
          <div className="acoes">
            <Campo
              titulo="Início"
              type="date"
              value={periodo.inicio}
              onChange={(e) =>
                setPeriodo({ ...periodo, inicio: e.target.value })
              }
            />
            <Campo
              titulo="Fim"
              type="date"
              value={periodo.fim}
              onChange={(e) => setPeriodo({ ...periodo, fim: e.target.value })}
            />
          </div>
          <Indicadores periodo={periodo} />
        </>
      )}
    </>
  );
}
function Indicadores({ periodo }) {
  const q = useConsulta(
    `/dashboard?inicio=${periodo.inicio}&fim=${periodo.fim}`,
    true,
  );
  return (
    <Consulta consulta={q}>
      {(d) => (
        <>
          <section className="indicadores">
            {[
              ["Atrasos", d?.totais?.atrasos ?? 0],
              ["Faltas", d?.totais?.faltas ?? 0],
              ["Pontos ativos no período", d?.totais?.pontosAtivos ?? 0],
              ["OS abertas no período", d?.ordensAbertas ?? 0],
              ["OS concluídas do período", d?.ordensConcluidas ?? 0],
            ].map(([nome, valor]) => (
              <article className="cartao" key={nome}>
                <strong>{valor}</strong>
                <p>{nome}</p>
              </article>
            ))}
          </section>
          <h2>Ocorrências não justificadas por aluno</h2>
          <Tabela
            colunas={["Aluno", "Ocorrências"]}
            itens={d?.ranking}
            linha={(a) => (
              <tr key={a.id}>
                <td>{a.nome}</td>
                <td>{a.total}</td>
              </tr>
            )}
          />
        </>
      )}
    </Consulta>
  );
}
