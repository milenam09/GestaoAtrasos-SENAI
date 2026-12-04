import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { Header, Busca } from "../professor/UI.jsx";
import { Icon } from "../aluno/Visual.jsx";
import { dataHoje } from "../shared/datas.js";
import { enviar } from "../../services/api.js";
export default function NovaOrdemGestor() {
  const { usuario } = useAuth(),
    navigate = useNavigate(),
    base = inicioPerfil(usuario.perfil);
  const [buscar, setBuscar] = useState(""),
    [aluno, setAluno] = useState(null),
    [busy, setBusy] = useState(false),
    [erro, setErro] = useState(""),
    [motivo, setMotivo] = useState(""),
    [observacoes, setObservacoes] = useState("");
  const matriculas = useConsulta(
    "/gestao/matriculas?buscar=" + encodeURIComponent(buscar),
  );
  const professores = useConsulta(
    "/gestao/turmas/" + (aluno?.turmaId || 0) + "/professores",
  );
  async function salvar(e) {
    e.preventDefault();
    if (!aluno) {
      setErro("Selecione um aluno com matrícula vigente.");
      return;
    }
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErro("");
    try {
      const o = await enviar("/gestao/ordens", {
        matriculaId: aluno.id,
        tipoOcorrencia: f.get("tipo"),
        motivo: f.get("motivo"),
        dataOcorrencia: f.get("data"),
        prioridade: f.get("prioridade"),
        professorResponsavelId: f.get("professor")
          ? Number(f.get("professor"))
          : null,
        observacoes: f.get("observacoes"),
      });
      navigate(base + "/ocorrencias?os=" + o.id);
    } catch (err) {
      setErro(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header
        titulo="Acolhimentos"
        subtitulo="Registre uma nova Ordem de Serviço para acompanhamento do aluno."
      />
      <form className="gestor-form" onSubmit={salvar}>
        <fieldset disabled={busy}>
          <section className="gestor-form-painel">
            <h2>
              <b>1</b> Dados do aluno
            </h2>
            <div className="gestor-form-grid">
              <div>
                <Busca
                  valor={buscar}
                  mudar={(v) => {
                    setBuscar(v);
                    setAluno(null);
                  }}
                  placeholder="Buscar aluno por nome, CPF ou turma"
                />
                {!aluno && (
                  <Consulta consulta={matriculas}>
                    {(d) => (
                      <div
                        className="gestor-resultados"
                        aria-label="Selecionar aluno"
                      >
                        {d.length ? (
                          d.map((m) => (
                            <button
                              type="button"
                              key={m.id}
                              onClick={() => {
                                setAluno(m);
                                setBuscar(m.aluno);
                              }}
                            >
                              {m.aluno}
                              <small>
                                {m.turma} · {m.curso}
                              </small>
                            </button>
                          ))
                        ) : (
                          <p>Nenhum aluno com matrícula vigente encontrado.</p>
                        )}
                      </div>
                    )}
                  </Consulta>
                )}
              </div>
              <label>
                RA
                <input value="Não cadastrado no sistema" readOnly />
              </label>
            </div>
            <div className="gestor-aluno-selecionado">
              <span>
                <Icon nome="usuario" size={32} />
              </span>
              <div>
                <strong>Aluno selecionado</strong>
                <p>{aluno?.aluno || "Selecione um aluno acima"}</p>
                <small>
                  {aluno
                    ? "Matrícula: " +
                      aluno.id +
                      " · Turma: " +
                      aluno.turma +
                      " · " +
                      aluno.curso
                    : "A turma será preenchida automaticamente."}
                </small>
              </div>
            </div>
          </section>
          <section className="gestor-form-painel">
            <h2>
              <b>2</b> Motivo da OS
            </h2>
            <div className="gestor-form-grid">
              <label>
                Tipo de ocorrência
                <select name="tipo" required defaultValue="">
                  <option value="" disabled>
                    Selecione o tipo
                  </option>
                  {[
                    "Atraso recorrente",
                    "Faltas recorrentes",
                    "Justificativa",
                    "Questão pessoal",
                    "Outro",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Descrição detalhada
                <textarea name="motivo" required maxLength={500} rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Descreva o motivo da ocorrência..." />
                <small className="gestor-limite">{motivo.length}/500</small>
              </label>
              <label>
                Data da ocorrência
                <input
                  name="data"
                  type="date"
                  required
                  defaultValue={dataHoje()}
                />
              </label>
              <label>
                Prioridade
                <select name="prioridade" defaultValue="Alta">
                  {["Alta", "Média", "Baixa"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>
          <section className="gestor-form-painel">
            <h2>
              <b>3</b> Informações adicionais
            </h2>
            <div className="gestor-form-grid">
              <label>
                Professor responsável (opcional)
                <select
                  name="professor"
                  key={aluno?.turmaId || 0}
                  defaultValue=""
                >
                  <option value="">Selecione o professor</option>
                  {(professores.dados || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
                {professores.erro && (
                  <small role="alert">{professores.erro}</small>
                )}
              </label>
              <label>
                Turma
                <input
                  readOnly
                  value={aluno?.turma || ""}
                  placeholder="Preenchida ao selecionar o aluno"
                />
              </label>
              <label className="gestor-linha-inteira">
                Observações compartilhadas (opcional)
                <textarea name="observacoes" maxLength={500} rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Adicione observações adicionais..." />
                <small className="gestor-limite">
                  {observacoes.length}/500 · Registre informações sigilosas no
                  atendimento restrito da OS.
                </small>
              </label>
            </div>
          </section>
          {erro && <p role="alert">{erro}</p>}
          <div className="gestor-form-acoes">
            <Link className="gestor-botao-outline" to={base + "/ocorrencias"}>
              Cancelar
            </Link>
            <button type="submit" disabled={busy || !aluno}>
              {busy ? "Salvando…" : "Salvar OS"}
            </button>
          </div>
        </fieldset>
      </form>
    </>
  );
}
