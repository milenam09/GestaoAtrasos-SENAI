import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Acao } from "../shared/UI.jsx";
import { dataHora } from "../shared/datas.js";
import { enviar } from "../../services/api.js";
import { useAuth } from "../auth/useAuth.js";
export default function Presencas() {
  const [pagina, setPagina] = useState(1);
  const q = useConsulta(`/presencas?pagina=${pagina}`, true);
  const { usuario } = useAuth();
  const aluno = usuario.perfil === "Aluno";
  return (
    <>
      <h1>{aluno ? "Minhas presenças" : "Frequência e liberação"}</h1>
      <p>
        Atrasos e faltas somam pontos. Justificativas aprovadas retiram o ponto
        correspondente.
      </p>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <Tabela
              colunas={[
                "Aluno",
                "Data",
                "Tipo",
                "Previsto",
                "Chegada",
                "Minutos",
                "Justificado",
                "Liberação",
                ...(!aluno ? ["Ações"] : []),
              ]}
              itens={d?.items}
              linha={(p) => (
                <tr key={p.id}>
                  <td>{p.aluno}</td>
                  <td>{p.data}</td>
                  <td>{p.tipo}</td>
                  <td>{p.horarioPrevisto}</td>
                  <td>{dataHora(p.chegadaEm)}</td>
                  <td>{p.minutosAtraso}</td>
                  <td>{p.justificada ? "Sim" : "Não"}</td>
                  <td>{p.liberacao}</td>
                  {!aluno && (
                    <td>
                      {["Liberado", "Retido"].map((status) => (
                        <Acao
                          key={status}
                          executar={() =>
                            enviar(
                              `/presencas/${p.id}/liberacao`,
                              { status, versao: p.versao },
                              "PUT",
                            )
                          }
                          concluido={q.atualizar}
                        >
                          {status === "Liberado" ? "Liberar" : "Reter"}
                        </Acao>
                      ))}
                    </td>
                  )}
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
              <span>
                Página {pagina} · {d?.total} registros
              </span>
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
    </>
  );
}
