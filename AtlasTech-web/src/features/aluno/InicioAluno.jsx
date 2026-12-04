import { consultaInicio } from "../shared/consultaInicio.js";
import { useAuth } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { InicioPortal, IndicadoresInicio, PainelInicio, AlertaInicio, AcessosInicio } from "../shared/InicioPortal.jsx";
import banner from "../../assets/banner.png";

function numero(valor) {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0 ? valor : null;
}
function texto(valor, padrao = "Não informado") {
  return typeof valor === "string" && valor.trim() ? valor : padrao;
}
function ResumoAluno({ resumo }) {
  const matricula = resumo.matricula && typeof resumo.matricula === "object" && !Array.isArray(resumo.matricula) ? resumo.matricula : null;
  const percentual = numero(resumo.percentualPresenca);
  const presenca = percentual === null ? null : Math.min(100, percentual);
  return <>
    <IndicadoresInicio itens={[
      { titulo: "Presença", valor: presenca === null ? "—" : presenca + "%", descricao: "Frequência registrada", icone: "check", to: "/aluno/presencas" },
      { titulo: "Meus atrasos", valor: numero(resumo.totalAtrasos), descricao: "Total de atrasos registrados", icone: "relogio", to: "/aluno/presencas" },
      { titulo: "Ocorrências em aberto", valor: numero(resumo.ordensAbertas), descricao: "Acompanhamentos em andamento", icone: "arquivo", to: "/aluno/ocorrencias" },
      { titulo: "Atestados enviados", valor: numero(resumo.documentosEnviadosMes), descricao: "Documentos enviados neste mês", icone: "calendario", to: "/aluno/documentos" },
    ]} />
    <div className="portal-inicio-colunas">
      <PainelInicio titulo="Minha turma" icone="formacao">
        {matricula ? <><p className="portal-inicio-curso">{[texto(matricula.turma, ""), texto(matricula.curso, "")].filter(Boolean).join(" · ") || "Turma não informada"}</p><dl className="portal-inicio-dados"><div><dt>Turno</dt><dd>{texto(matricula.turno)}</dd></div><div><dt>Período</dt><dd>{texto(matricula.periodo)}</dd></div></dl></> : <p className="portal-inicio-vazio">Você ainda não está vinculado a uma turma.</p>}
      </PainelInicio>
      <PainelInicio titulo="Minha frequência" icone="calendario" to="/aluno/presencas" acao="Ver histórico">
        <div className="portal-inicio-frequencia"><div className="portal-inicio-circulo" role="img" aria-label={presenca === null ? "Frequência ainda sem registros" : "Presença registrada: " + presenca + "%"} style={{ "--presenca": (presenca ?? 0) + "%" }}><span>{presenca === null ? "—" : presenca + "%"}</span></div><div><strong>{texto(resumo.statusAtual, "Sem registros")}</strong><p>{presenca === null ? "Sua frequência aparecerá após os primeiros registros." : "Acompanhe sua presença e consulte o histórico de atrasos."}</p></div></div>
      </PainelInicio>
    </div>
    <AlertaInicio titulo="Mantenha seu cadastro atualizado!" texto="Assim, conseguimos te avisar sobre eventos e comunicados importantes." to="/aluno/perfil" acao="Ver perfil" />
  </>;
}
export default function InicioAluno() {
  const { usuario } = useAuth();
  const q = useConsulta("/aluno/resumo", true);
  const consulta = consultaInicio(q, "Não foi possível carregar o resumo do aluno. Tente novamente.");
  return <InicioPortal nome={usuario.nome} subtitulo="Veja seu resumo escolar e acompanhe sua frequência e seus acolhimentos.">
    <section className="portal-inicio-banner" aria-label="Seu futuro começa com o seu esforço de hoje. SENAI.">
      <div className="portal-banner-mensagem">
        <p>Seu futuro começa com<br />o seu esforço de hoje.</p>
        <span aria-hidden="true" />
      </div>
      <div className="portal-banner-foto"><img src={banner} alt="" /></div>
    </section>
    <Consulta consulta={consulta}>{(r) => <ResumoAluno resumo={r} />}</Consulta>
    <AcessosInicio itens={[["/aluno/registrar-chegada", "Registrar atraso", "qr"], ["/aluno/presencas", "Meus atrasos", "relogio"], ["/aluno/documentos", "Atestados", "arquivo"], ["/aluno/perfil", "Perfil", "usuario"]]} />
  </InicioPortal>;
}
