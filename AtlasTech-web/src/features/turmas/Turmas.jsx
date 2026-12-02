import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Formulario, Campo, Acao } from "../shared/UI.jsx";
import { dataHoje } from "../shared/datas.js";
import { enviar } from "../../services/api.js";
export default function Turmas() {
  const q = useConsulta("/turmas");
  const modelos = useConsulta("/modelos-ensino");
  const matriculas = useConsulta("/matriculas");
  const pessoas = useConsulta("/pessoas");
  return (
    <>
      <h1>Turmas e matrículas</h1>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <Tabela
              colunas={["ID", "Turma", "Curso", "Turno", "Entrada", "Modelo"]}
              itens={d}
              linha={(t) => (
                <tr key={t.idTurma}>
                  <td>{t.idTurma}</td>
                  <td>{t.sigla}</td>
                  <td>{t.curso}</td>
                  <td>{t.turno}</td>
                  <td>{t.horarioEntrada}</td>
                  <td>
                    <ClassificarModelo
                      key={t.modeloEnsinoId}
                      turma={t}
                      modelos={modelos.dados}
                      atualizar={q.atualizar}
                    />
                  </td>
                </tr>
              )}
            />
            <details>
              <summary>Nova turma</summary>
              <Consulta consulta={modelos}>
                {(ms) => (
                  <Formulario
                    salvar={async (f) => {
                      await enviar("/turmas", {
                        curso: f.get("curso"),
                        sigla: f.get("sigla"),
                        periodo: f.get("periodo"),
                        turno: f.get("turno"),
                        horarioEntrada: f.get("horario") + ":00",
                        modeloEnsinoId: Number(f.get("modelo")),
                      });
                      q.atualizar();
                    }}
                  >
                    <Campo
                      titulo="Sigla"
                      name="sigla"
                      required
                      maxLength={20}
                    />
                    <Campo
                      titulo="Curso"
                      name="curso"
                      required
                      maxLength={100}
                    />
                    <Campo
                      titulo="Período"
                      name="periodo"
                      required
                      maxLength={30}
                    />
                    <Campo
                      titulo="Turno"
                      name="turno"
                      required
                      maxLength={20}
                    />
                    <Campo
                      titulo="Horário de entrada"
                      name="horario"
                      type="time"
                      required
                    />
                    <Campo titulo="Modelo de ensino">
                      <select name="modelo" required>
                        <option value="">Selecione</option>
                        {Array.isArray(ms) &&
                          ms.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.nome} · limite {m.limiteOcorrencias} ·
                              tolerância {m.toleranciaMinutos}min
                            </option>
                          ))}
                      </select>
                    </Campo>
                  </Formulario>
                )}
              </Consulta>
            </details>
            <Consulta consulta={pessoas}>
              {(ps) => (
                <>
                  <details>
                    <summary>Matricular aluno</summary>
                    <Formulario
                      salvar={async (f) => {
                        await enviar("/matriculas", {
                          alunoId: Number(f.get("aluno")),
                          turmaId: Number(f.get("turma")),
                          inicio: f.get("inicio"),
                        });
                        matriculas.atualizar();
                      }}
                    >
                      <Campo titulo="Aluno">
                        <select name="aluno" required>
                          <option value="">Selecione</option>
                          {Array.isArray(ps) &&
                            ps
                              .filter((p) => p.perfil === "Aluno")
                              .map((p) => (
                                <option key={p.idUsuario} value={p.idUsuario}>
                                  {p.nome}
                                </option>
                              ))}
                        </select>
                      </Campo>
                      <Campo titulo="Turma">
                        <select name="turma" required>
                          <option value="">Selecione</option>
                          {Array.isArray(d) &&
                            d.map((t) => (
                              <option key={t.idTurma} value={t.idTurma}>
                                {t.sigla}
                              </option>
                            ))}
                        </select>
                      </Campo>
                      <Campo
                        titulo="Início"
                        name="inicio"
                        type="date"
                        defaultValue={dataHoje()}
                        required
                      />
                    </Formulario>
                  </details>
                  <details>
                    <summary>Vincular professor</summary>
                    <Formulario
                      salvar={(f) =>
                        enviar(`/turmas/${f.get("turma")}/professores`, {
                          professorId: Number(f.get("professor")),
                        })
                      }
                    >
                      <Campo titulo="Professor">
                        <select name="professor" required>
                          <option value="">Selecione</option>
                          {Array.isArray(ps) &&
                            ps
                              .filter((p) => p.perfil === "Professor")
                              .map((p) => (
                                <option key={p.idUsuario} value={p.idUsuario}>
                                  {p.nome}
                                </option>
                              ))}
                        </select>
                      </Campo>
                      <Campo titulo="Turma">
                        <select name="turma" required>
                          <option value="">Selecione</option>
                          {Array.isArray(d) &&
                            d.map((t) => (
                              <option key={t.idTurma} value={t.idTurma}>
                                {t.sigla}
                              </option>
                            ))}
                        </select>
                      </Campo>
                    </Formulario>
                  </details>
                </>
              )}
            </Consulta>
          </>
        )}
      </Consulta>
      <h2>Matrículas</h2>
      <Consulta consulta={matriculas}>
        {(d) => (
          <Tabela
            colunas={["Aluno", "Turma", "Início", "Fim", "Ações"]}
            itens={d}
            linha={(m) => (
              <tr key={m.id}>
                <td>{m.aluno}</td>
                <td>{m.turma}</td>
                <td>{m.inicio}</td>
                <td>{m.fim || "Vigente"}</td>
                <td>
                  {!m.fim && (
                    <Acao
                      executar={() =>
                        enviar(
                          `/matriculas/${m.id}/encerrar`,
                          { fim: dataHoje(), versao: m.versao },
                          "PUT",
                        )
                      }
                      concluido={matriculas.atualizar}
                    >
                      Encerrar hoje
                    </Acao>
                  )}
                </td>
              </tr>
            )}
          />
        )}
      </Consulta>
    </>
  );
}
function ClassificarModelo({ turma, modelos, atualizar }) {
  const [modelo, setModelo] = useState(String(turma.modeloEnsinoId));
  if (!Array.isArray(modelos)) return <span>Carregando modelos…</span>;
  return (
    <>
      <label>
        Modelo da turma {turma.sigla}
        <select value={modelo} onChange={(e) => setModelo(e.target.value)}>
          {modelos.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </select>
      </label>
      <Acao
        executar={() =>
          enviar(
            `/turmas/${turma.idTurma}/modelo-ensino`,
            { modeloEnsinoId: Number(modelo) },
            "PUT",
          )
        }
        concluido={atualizar}
      >
        Salvar modelo
      </Acao>
    </>
  );
}
