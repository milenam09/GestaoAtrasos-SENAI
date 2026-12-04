import { Link } from "react-router-dom";
import { Icon } from "../aluno/Visual.jsx";
import { MenuIcon } from "./MenuIcon.jsx";
import "./inicio-portal.css";

export function InicioPortal({ nome, subtitulo, children }) {
  const primeiroNome = nome?.trim().split(/\s+/)[0] || "";
  return <div className="portal-inicio">
    <header className="portal-inicio-cabecalho"><h1>Olá{primeiroNome ? ", " + primeiroNome : ""}! <span aria-hidden="true">👋</span></h1><p>{subtitulo}</p></header>
    {children}
  </div>;
}
export function IndicadoresInicio({ itens }) {
  return <div className="portal-inicio-indicadores">{itens.map(({ titulo, valor, descricao, icone, to }) => {
    const conteudo = <><h2><MenuIcon nome={icone} />{titulo}</h2><strong>{valor ?? "—"}</strong><p>{descricao}</p></>;
    return to ? <Link className="portal-inicio-indicador" key={titulo} to={to}>{conteudo}</Link> : <article className="portal-inicio-indicador" key={titulo}>{conteudo}</article>;
  })}</div>;
}
export function PainelInicio({ titulo, icone, to, acao = "Ver todos", children }) {
  return <section className="portal-inicio-painel"><header><h2><MenuIcon nome={icone} />{titulo}</h2>{to && <Link to={to}>{acao} <Icon nome="seta" size={18} /></Link>}</header><div className="portal-inicio-painel-corpo">{children}</div></section>;
}
export function AlertaInicio({ titulo, texto, to, acao = "Ver detalhes" }) {
  return <Link className="portal-inicio-alerta" to={to}><Icon nome="info" size={32} /><div><strong>{titulo}</strong><p>{texto}</p></div><span>{acao} <Icon nome="seta" size={20} /></span></Link>;
}
export function AcessosInicio({ itens }) {
  return <section className="portal-inicio-acessos" aria-labelledby="portal-acessos-titulo"><h2 id="portal-acessos-titulo">Acesso rápido</h2><nav aria-label="Acesso rápido">{itens.map(([to, titulo, icone]) => <Link key={to} to={to}><MenuIcon nome={icone} /><span>{titulo}</span><Icon nome="seta" size={18} /></Link>)}</nav></section>;
}
