import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Campo, Formulario, Acao } from "../shared/UI.jsx";
import { dataHoje } from "../shared/datas.js";
import { useAuth } from "../auth/useAuth.js";
import { enviar } from "../../services/api.js";
function NovaAula({ atualizar }) {
  const q = useConsulta("/turmas");
  return (
    <Consulta consulta={q}>
      {(d) => (
        <Formulario
          texto="Adicionar aula"
          salvar={async (f) => {
            await enviar("/aulas", {
              turmaId: Number(f.get("turma")),
              data: f.get("data"),
              inicio: f.get("inicio") + ":00",
              fim: f.get("fim") + ":00",
            });
            atualizar();
          }}
        >
          <Campo titulo="Turma">
            <select name="turma" required>
              <option value="">Selecione</option>
              {Array.isArray(d) &&
                d.map((t) => (
                  <option key={t.idTurma} value={t.idTurma}>
                    {t.sigla} · {t.curso}
                  </option>
                ))}
            </select>
          </Campo>
          <Campo
            titulo="Data letiva"
            name="data"
            type="date"
            required
            defaultValue={dataHoje()}
          />
          <Campo titulo="Início" name="inicio" type="time" required />
          <Campo titulo="Término" name="fim" type="time" required />
        </Formulario>
      )}
    </Consulta>
  );
}
export default function Aulas() {
  const [data, setData] = useState(dataHoje());
  const q = useConsulta(`/aulas?data=${data}`, true);
  const { usuario } = useAuth();
  const gestao = ["AQV", "Coordenação", "Administrador"].includes(
    usuario.perfil,
  );
  return (
    <>
      <h1>Agenda e frequência</h1>
      <p>
        Somente aulas cadastradas contam como dias letivos. Feriados e aulas
        canceladas não geram faltas.
      </p>
      <Campo
        titulo="Data"
        type="date"
        value={data}
        onChange={(e) => setData(e.target.value)}
      />
      <Consulta consulta={q}>
        {(d) => (
          <Tabela
            colunas={[
              "Turma",
              "Data",
              "Horário",
              "Situação",
              ...(usuario.perfil !== "Aluno" ? ["Ações"] : []),
            ]}
            itens={d}
            linha={(a) => (
              <tr key={a.id}>
                <td>#{a.turmaId}</td>
                <td>{a.data}</td>
                <td>
                  {a.inicio}–{a.fim}
                </td>
                <td>
                  {a.cancelada
                    ? "Cancelada"
                    : a.frequenciaFechada
                      ? "Frequência fechada"
                      : "Aberta"}
                </td>
                {usuario.perfil !== "Aluno" && (
                  <td>
                    {!a.cancelada && !a.frequenciaFechada && (
                      <>
                        <Acao
                          executar={() =>
                            enviar(`/aulas/${a.id}/fechar-frequencia`, {})
                          }
                          concluido={q.atualizar}
                        >
                          Fechar frequência e registrar faltas
                        </Acao>
                        {gestao && (
                          <Acao
                            executar={() =>
                              enviar(`/aulas/${a.id}/cancelar`, {})
                            }
                            concluido={q.atualizar}
                          >
                            Cancelar aula
                          </Acao>
                        )}
                      </>
                    )}
                  </td>
                )}
              </tr>
            )}
          />
        )}
      </Consulta>
      {gestao && (
        <details>
          <summary>Adicionar dia letivo</summary>
          <NovaAula atualizar={q.atualizar} />
        </details>
      )}
    </>
  );
}
