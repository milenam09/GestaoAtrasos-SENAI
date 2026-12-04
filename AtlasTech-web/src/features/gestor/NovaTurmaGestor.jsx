import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { Header } from "../professor/UI.jsx";
import { Icon } from "../aluno/Visual.jsx";
import { dataHoje } from "../shared/datas.js";
import { enviar } from "../../services/api.js";
const dias = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];
export default function NovaTurmaGestor() {
  const { usuario } = useAuth(),
    navigate = useNavigate(),
    base = inicioPerfil(usuario.perfil);
  const modelos = useConsulta("/modelos-ensino");
  const [horarios, setHorarios] = useState([]),
    [dia, setDia] = useState("1"),
    [inicio, setInicio] = useState("18:30"),
    [fim, setFim] = useState("22:00"),
    [busy, setBusy] = useState(false),
    [erro, setErro] = useState("");
  function adicionar() {
    if (!inicio || !fim || fim <= inicio) {
      setErro("O horário final deve ser posterior ao início.");
      return;
    }
    if (
      horarios.some(
        (h) => h.dia === Number(dia) && h.inicio < fim && inicio < h.fim,
      )
    ) {
      setErro("Esse dia já possui uma aula nesse horário.");
      return;
    }
    setHorarios([...horarios, { dia: Number(dia), inicio, fim }]);
    setErro("");
  }
  async function salvar(e) {
    e.preventDefault();
    if (!horarios.length) {
      setErro("Adicione ao menos um dia à agenda de aulas.");
      return;
    }
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErro("");
    try {
      await enviar("/gestao/turmas", {
        curso: f.get("curso"),
        sigla: f.get("sigla"),
        turno: f.get("turno"),
        periodo: f.get("periodo"),
        modeloEnsinoId: Number(f.get("modelo")),
        sala: f.get("sala") || null,
        capacidade: f.get("capacidade") ? Number(f.get("capacidade")) : null,
        inicio: f.get("de"),
        fim: f.get("ate"),
        horarios: horarios.map((h) => ({
          ...h,
          inicio: h.inicio + ":00",
          fim: h.fim + ":00",
        })),
      });
      navigate(base + "/turmas");
    } catch (err) {
      setErro(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header
        titulo="Nova turma"
        subtitulo="Defina o curso e os horários das aulas."
      />
      <form className="gestor-form gestor-nova-turma" onSubmit={salvar}>
        <fieldset disabled={busy}>
          <section className="gestor-form-painel">
            <h2>
              <Icon nome="arquivo" size={27} /> Informações da turma
            </h2>
            <div className="gestor-form-grid">
              <label>
                Curso
                <input
                  name="curso"
                  required
                  maxLength={100}
                  placeholder="Ex.: Técnico em Mecatrônica"
                />
              </label>
              <label>
                Nome da turma
                <input
                  name="sigla"
                  required
                  maxLength={20}
                  placeholder="Ex.: MEC-2026-02"
                />
              </label>
              <label>
                Turno
                <select name="turno" required defaultValue="">
                  <option value="" disabled>
                    Selecione
                  </option>
                  {["Manhã", "Tarde", "Noturno", "Integral"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Período
                <input
                  name="periodo"
                  required
                  maxLength={30}
                  placeholder="Ex.: 2º semestre de 2026"
                />
              </label>
              <label>
                Sala (opcional)
                <input
                  name="sala"
                  maxLength={80}
                  placeholder="Ex.: Laboratório 04"
                />
              </label>
              <label>
                Capacidade de alunos
                <input
                  name="capacidade"
                  type="number"
                  min={1}
                  max={200}
                  placeholder="Vagas disponíveis"
                />
              </label>
              <Consulta consulta={modelos}>
                {(d) => (
                  <label>
                    Modelo de ensino
                    <select name="modelo" required defaultValue="">
                      <option value="" disabled>
                        Selecione
                      </option>
                      {d.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nome}
                        </option>
                      ))}
                    </select>
                    {!d.length && (
                      <small role="alert">
                        Nenhum modelo cadastrado. Execute a inicialização do
                        banco.
                      </small>
                    )}
                  </label>
                )}
              </Consulta>
              <p className="gestor-regra">
                Comunidade e SEDUC: 3 ocorrências acumuladas e tolerância de 0
                minutos.
              </p>
            </div>
          </section>
          <section className="gestor-form-painel">
            <h2 className="gestor-agenda-titulo">
              <Icon nome="calendario" size={27} /> Agenda de aulas
            </h2>
            <div className="gestor-form-grid">
              <label>
                Data inicial
                <input
                  type="date"
                  name="de"
                  required
                  defaultValue={dataHoje()}
                />
              </label>
              <label>
                Data final
                <input type="date" name="ate" required min={dataHoje()} />
              </label>
            </div>
            <div className="gestor-agenda">
              <label>
                Dia da semana
                <select value={dia} onChange={(e) => setDia(e.target.value)}>
                  {dias.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Horário de início
                <input
                  type="time"
                  value={inicio}
                  onChange={(e) => setInicio(e.target.value)}
                />
              </label>
              <label>
                Horário de fim
                <input
                  type="time"
                  value={fim}
                  onChange={(e) => setFim(e.target.value)}
                />
              </label>
              <button
                className="gestor-botao-outline"
                type="button"
                onClick={adicionar}
              >
                Adicionar dia
              </button>
            </div>
            {horarios.length > 0 && (
              <ul className="gestor-dias">
                {horarios.map((h, i) => (
                  <li key={h.dia + "-" + h.inicio}>
                    {dias[h.dia]} · {h.inicio} – {h.fim}
                    <button
                      type="button"
                      aria-label={"Remover " + dias[h.dia] + " às " + h.inicio}
                      onClick={() =>
                        setHorarios(horarios.filter((_, n) => n !== i))
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="gestor-dica">
              <Icon nome="info" size={24} />
              <p>
                Inclua os dias de aula antes de salvar a turma. As aulas serão
                criadas no período informado.
              </p>
            </div>
            {erro && <p role="alert">{erro}</p>}
          </section>
            <div className="gestor-form-acoes">
              <Link className="gestor-botao-outline" to={base + "/turmas"}>
                Cancelar
              </Link>
              <button type="submit" disabled={busy || !modelos.dados?.length}>
                {busy ? "Salvando…" : "Salvar turma"}
              </button>
            </div>
        </fieldset>
      </form>
    </>
  );
}
