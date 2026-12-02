import { MenuIcon } from "../shared/MenuIcon.jsx";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { Icon } from "../aluno/Visual.jsx";
import { ProfIcon } from "./ProfessorLayout.jsx";
export default function InicioProfessor() {
  const { usuario } = useAuth();
  const q = useConsulta("/professor/inicio", true);
  const consulta = {
    ...q,
    erro:
      q.erro ||
      (!q.carregando &&
      (!q.dados || typeof q.dados !== "object" || Array.isArray(q.dados))
        ? "Não foi possível carregar o resumo das turmas. Tente novamente."
        : ""),
  };
  return (
    <>
      <header className="professor-boas-vindas">
        <h1>
          Olá, {usuario.nome.split(" ")[0]}! <span aria-hidden="true">👋</span>
        </h1>
        <p>Veja o resumo das suas turmas e acompanhe os atrasos dos alunos.</p>
      </header>
      <Consulta consulta={consulta}>
        {(d) => (
          <section className="professor-inicio-painel">
            <div className="professor-cards">
              {[
                [
                  "Total de alunos",
                  d?.totalAlunos,
                  "vermelho",
                  "alunos",
                  "Nas suas turmas.",
                ],
                [
                  "Atrasos hoje",
                  d?.atrasosHoje,
                  "amarelo",
                  "arquivo",
                  "Registros de hoje.",
                ],
                [
                  "Em atendimento",
                  d?.emAtendimento,
                  "roxo",
                  "relogio",
                  "Aguardando retorno.",
                ],
                [
                  "Concluídos hoje",
                  d?.concluidosHoje,
                  "verde",
                  "check",
                  "Finalizados.",
                ],
              ].map(([titulo, valor, cor, icone, desc]) => (
                <article className={`professor-indicador ${cor}`} key={titulo}>
                  <h3>
                    {icone && <ProfIcon nome={icone} size={26} />} {titulo}
                  </h3>
                  <strong>{valor ?? "—"}</strong>
                  <p>{desc}</p>
                </article>
              ))}
            </div>
            <div className="professor-inicio-colunas">
              <section className="professor-quadro">
                <header>
                  <h2>
                    <MenuIcon nome="formacao" />
                    Minhas turmas
                  </h2>
                  <Link to="/professor/turmas">
                    Ver todas <Icon nome="seta" size={22} />
                  </Link>
                </header>
                <div className="professor-turmas-lista">
                  {Array.isArray(d?.turmas) && d.turmas.length ? (
                    d.turmas.map((t) => (
                      <Link to={`/professor/turmas/${t.id}`} key={t.id}>
                        <span className="professor-sigla">
                          {t.sigla || "Turma"}
                        </span>
                        <div>
                          <strong>{t.curso}</strong>
                          <small>
                            {t.totalAlunos} alunos ·{" "}
                            {t.horarioEntrada?.slice(0, 5)}
                          </small>
                        </div>
                        <b>
                          {t.atrasosHoje}{" "}
                          {t.atrasosHoje === 1 ? "atraso hoje" : "atrasos hoje"}
                        </b>
                      </Link>
                    ))
                  ) : (
                    <p className="professor-vazio">
                      Você ainda não possui turmas vinculadas.
                    </p>
                  )}
                </div>
              </section>
              <section className="professor-quadro">
                <header>
                  <h2>
                    <ProfIcon nome="alunos" size={30} />
                    Alunos com mais ocorrências
                  </h2>
                  <Link to="/professor/alunos">
                    Ver todos <Icon nome="seta" size={22} />
                  </Link>
                </header>
                <div className="professor-ranking">
                  {Array.isArray(d?.ranking) && d.ranking.length ? (
                    d.ranking.map((a, i) => (
                      <Link
                        key={`${a.id}-${a.turma}`}
                        to={`/professor/alunos?alunoId=${a.id}`}
                      >
                        <span>{i + 1}</span>
                        <strong>{a.nome}</strong>
                        <small>{a.turma}</small>
                        <b>
                          {a.total}{" "}
                          {a.total === 1 ? "ocorrência" : "ocorrências"}
                        </b>
                      </Link>
                    ))
                  ) : (
                    <p className="professor-vazio">
                      Nenhuma ocorrência registrada nas suas turmas.
                    </p>
                  )}
                </div>
              </section>
            </div>
            <Link className="professor-alerta" to="/professor/alunos">
              <Icon nome="info" size={38} />
              <p>
                <strong>Alertas importantes!</strong>
                <br />
                {d?.alertas
                  ? `${d.alertas} alunos atingiram três ocorrências acumuladas.`
                  : "Nenhum aluno com alerta de recorrência no momento."}
              </p>
              <span>Ver Detalhes →</span>
            </Link>
          </section>
        )}
      </Consulta>
    </>
  );
}
