import { Link } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { Icon } from "../aluno/Visual.jsx";
import { Badge } from "../professor/UI.jsx";
export default function InicioGestor() {
  const { usuario } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const q = useConsulta("/gestao/inicio", true);
  return (
    <>
      <header className="professor-boas-vindas">
        <h1>Olá, {usuario.nome.split(" ")[0]}!</h1>
        <p>Aqui está um resumo das suas atividades de hoje.</p>
      </header>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <div className="professor-cards gestor-cards">
              {[
                [
                  "Total de casos",
                  d.totalCasos,
                  "casos ativos",
                  "vermelho",
                  "ocorrencias",
                ],
                [
                  "Em andamento",
                  d.emAndamento,
                  "Em andamento",
                  "amarelo",
                  "arquivo",
                ],
                [
                  "Aguardando retorno",
                  d.aguardandoRetorno,
                  "Aguardando retorno",
                  "roxo",
                  "turma",
                ],
                [
                  "Concluídos hoje",
                  d.concluidosHoje,
                  "Finalizados",
                  "verde",
                  "check",
                ],
              ].map(([t, v, s, cor, icone]) => (
                <Link
                  to={base + "/ocorrencias"}
                  className={"professor-indicador " + cor}
                  key={t}
                >
                  <h3>
                    <Icon nome={icone} size={22} />
                    {t}
                  </h3>
                  <strong>{v}</strong>
                  <p>{s}</p>
                </Link>
              ))}
            </div>
            <div className="gestor-inicio-colunas">
              <section className="gestor-quadro">
                <header>
                  <h2>Casos prioritários</h2>
                  <Link to={base + "/ocorrencias"}>Ver todos →</Link>
                </header>
                <div className="gestor-prioridades">
                  {d.prioridades.length ? (
                    d.prioridades.map((o) => (
                      <Link key={o.id} to={base + "/ocorrencias?os=" + o.id}>
                        <Badge valor={o.prioridade || "Não definida"} />
                        <div>
                          <strong>{o.nome}</strong>
                          <small>
                            Turma {o.turma} · {o.curso}
                          </small>
                          <small>{o.motivo}</small>
                        </div>
                        <span>›</span>
                      </Link>
                    ))
                  ) : (
                    <p className="gestor-vazio">Nenhum caso em aberto.</p>
                  )}
                </div>
              </section>
              <section className="gestor-quadro">
                <header>
                  <h2>Notificações recentes</h2>
                  <Link to={base + "/ocorrencias"}>Ver todas →</Link>
                </header>
                <div className="gestor-notificacoes">
                  {d.notificacoes.length ? (
                    d.notificacoes.map((n) => (
                      <Link
                        to={base + "/ocorrencias?os=" + n.ordemServicoId}
                        key={n.id}
                      >
                        <strong>
                          {n.statusNovo === "Concluída"
                            ? "Caso concluído"
                            : n.statusNovo === "Aberta"
                              ? "Novo caso atribuído"
                              : "Atendimento atualizado"}
                        </strong>
                        <div>
                          <small>{n.nome}</small>
                          <time dateTime={n.criadoEm}>
                            {new Date(n.criadoEm).toLocaleDateString("pt-BR")}
                          </time>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="gestor-vazio">Nenhuma notificação recente.</p>
                  )}
                </div>
              </section>
              <Link to={base + "/perfil"} className="gestor-lembrete">
                <span>◇</span>
                <strong>Mantenha seu cadastro sempre atualizado!</strong>
                <p>
                  Assim conseguimos te avisar sobre eventos e comunicados
                  importantes.
                </p>
              </Link>
            </div>
            <Link className="gestor-alerta" to={base + "/alunos"}>
              <Icon nome="info" size={27} />
              <div>
                <small>Alertas importantes</small>
                <p>
                  {d.alertas
                    ? d.alertas +
                      " matrícula(s) com 3 ou mais ocorrências não justificadas."
                    : "Nenhum aluno com limite de ocorrências atingido."}
                </p>
              </div>
              <span>Ver detalhes</span>
            </Link>
          </>
        )}
      </Consulta>
    </>
  );
}
