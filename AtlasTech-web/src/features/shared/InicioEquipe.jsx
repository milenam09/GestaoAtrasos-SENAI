import { consultaInicio } from "./consultaInicio.js";
import { Link } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useConsulta } from "./useConsulta.js";
import { Consulta } from "./UI.jsx";
import { InicioPortal, IndicadoresInicio, PainelInicio, AlertaInicio, AcessosInicio } from "./InicioPortal.jsx";

export default function InicioEquipe({ gestor = false }) {
  const { usuario } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const q = useConsulta(gestor ? "/gestao/resumo" : "/professor/inicio", true);
  const consulta = consultaInicio(q, "Não foi possível carregar o resumo das turmas. Tente novamente.");
  return <InicioPortal nome={usuario.nome} subtitulo="Veja o resumo das suas turmas e acompanhe os atrasos dos alunos.">
    <Consulta consulta={consulta}>{(d) => <>
      <IndicadoresInicio itens={[
        { titulo: "Total de alunos", valor: d.totalAlunos, descricao: "Nas suas turmas", icone: "grupos", to: base + "/alunos" },
        { titulo: "Atrasos hoje", valor: d.atrasosHoje, descricao: "Registros de hoje", icone: "calendario", to: base + "/alunos" },
        { titulo: "Em atendimento", valor: d.emAtendimento, descricao: "Acompanhamentos em andamento", icone: "relogio", to: base + "/ocorrencias" },
        { titulo: "Concluídos hoje", valor: d.concluidosHoje, descricao: "Acompanhamentos finalizados", icone: "check", to: base + "/ocorrencias" },
      ]} />
      <div className="portal-inicio-colunas">
        <PainelInicio titulo={gestor ? "Turmas" : "Minhas turmas"} icone="formacao" to={base + "/turmas"} acao="Ver todas">
          {Array.isArray(d.turmas) && d.turmas.length ? <div className="portal-inicio-lista">{d.turmas.map((t) => <Link key={t.id} to={base + "/turmas/" + t.id}>
            <span className="portal-inicio-sigla">{t.sigla || "Turma"}</span><div className="portal-inicio-identificacao"><strong>{t.curso}</strong><small>{t.totalAlunos} alunos · {t.horarioEntrada?.slice(0,5) || "Horário não informado"}</small></div><b className="portal-inicio-contagem">{t.atrasosHoje} {t.atrasosHoje === 1 ? "atraso hoje" : "atrasos hoje"}</b>
          </Link>)}</div> : <p className="portal-inicio-vazio">Você ainda não possui turmas vinculadas.</p>}
        </PainelInicio>
        <PainelInicio titulo="Alunos com mais ocorrências" icone="grupos" to={base + (gestor ? "/alunos/ranking" : "/alunos")}>
          {Array.isArray(d.ranking) && d.ranking.length ? <div className="portal-inicio-lista">{d.ranking.map((a,i) => <Link key={a.id + "-" + a.turma} to={base + "/alunos?alunoId=" + a.id}>
            <span className="portal-inicio-posicao">{i+1}</span><strong className="portal-inicio-identificacao">{a.nome}</strong><small>{a.turma}</small><b className="portal-inicio-contagem">{a.total} {a.total === 1 ? "ocorrência" : "ocorrências"}</b>
          </Link>)}</div> : <p className="portal-inicio-vazio">Nenhuma ocorrência registrada nas suas turmas.</p>}
        </PainelInicio>
      </div>
      <AlertaInicio titulo="Alertas importantes!" texto={d.alertas ? d.alertas + " matrícula(s) com três ou mais ocorrências acumuladas." : "Nenhum aluno com alerta de recorrência no momento."} to={base + "/alunos"} />
    </>}</Consulta>
    <AcessosInicio itens={[[base + "/ocorrencias", "Acolhimentos", "arquivo"], [base + "/turmas", gestor ? "Turmas" : "Minhas turmas", "formacao"], [base + "/alunos", "Alunos", "grupos"], [base + "/relatorios", "Relatórios", "relatorios"]]} />
  </InicioPortal>;
}
