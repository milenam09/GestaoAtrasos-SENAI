import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { enviar } from "../../services/api.js";
import { Header } from "../professor/UI.jsx";
import { Icon } from "../aluno/Visual.jsx";
import { conteudoQrChegada } from "../aluno/qrChegada.js";
import "./qrcode.css";

export default function QrCode() {
  const [codigo, setCodigo] = useState(null);
  const [erro, setErro] = useState("");
  const [gerando, setGerando] = useState(false);
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    if (!codigo) return undefined;
    const timer = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [codigo]);
  const restante = codigo ? Math.max(0, Math.ceil((new Date(codigo.expiraEm).getTime() - agora) / 1000)) : 0;
  const ativo = Boolean(codigo && restante > 0);
  const tempo = `${String(Math.floor(restante / 60)).padStart(2, "0")}:${String(restante % 60).padStart(2, "0")}`;
  async function gerar() {
    setGerando(true);
    setErro("");
    try {
      const r = await enviar("/qrcode/geral", {});
      if (typeof r?.token !== "string" || !r.token || !Number.isFinite(new Date(r.expiraEm).getTime()) || new Date(r.expiraEm).getTime() <= Date.now())
        throw new Error("Não foi possível gerar um QR Code válido. Tente novamente.");
      let conteudo;
      try {
        conteudo = conteudoQrChegada(r.token);
      } catch {
        throw new Error("O endereço do portal para o QR Code está inválido. Confira a configuração do sistema.");
      }
      setAgora(Date.now());
      setCodigo({ ...r, conteudo });
    } catch (e) {
      setErro(e.message);
    } finally {
      setGerando(false);
    }
  }
  return <div className="gestor-qr-pagina">
    <Header titulo="Gerar QR Code" subtitulo="Sistema de Gestão de Atrasos e Registro de Presença" />
    <div className="gestor-qr-grade">
      <section className="gestor-qr-instrucoes" aria-labelledby="qr-registro-titulo">
        <span className="gestor-qr-traco" aria-hidden="true" />
        <h2 id="qr-registro-titulo">Registro de presença</h2>
        <p>Gere um QR Code geral para que todos os alunos possam registrar sua presença.</p>
        <ol>
          <li><span>01</span><div><h3>Um código para todos</h3><p>O mesmo QR Code pode ser utilizado por todos os alunos da escola.</p></div></li>
          <li><span>02</span><div><h3>Validade de 15 minutos</h3><p>Após esse período, será necessário gerar um novo código.</p></div></li>
          <li><span>03</span><div><h3>Registro individual</h3><p>Cada aluno deve se identificar para registrar sua própria presença.</p></div></li>
        </ol>
      </section>
      <section className="gestor-qr-cartao" aria-labelledby="qr-geral-titulo">
        <header><div><h2 id="qr-geral-titulo">QR Code geral</h2><p>Disponível para todos os alunos</p></div><span className={ativo ? "gestor-qr-status ativo" : "gestor-qr-status"}>{ativo ? "Ativo" : codigo ? "Expirado" : "Aguardando"}</span></header>
        <div className="gestor-qr-corpo">
          {ativo ? <>
            <div className="gestor-qr-codigo"><QRCodeSVG value={codigo.conteudo} size={320} marginSize={4} level="M" boostLevel={false} title="QR Code geral para registro de presença" /></div>
            <h3>QR Code gerado!</h3><p className="gestor-qr-identificador">Código: {codigo.codigo}</p>
          </> : <div className="gestor-qr-vazio"><Icon nome="qr" size={96} /><h3>{codigo ? "QR Code expirado" : "Pronto para gerar"}</h3><p>{codigo ? "Gere um novo código para continuar os registros." : "Clique abaixo para disponibilizar o código na entrada."}</p></div>}
          <div className="gestor-qr-tempo"><span>Tempo restante</span><strong role="timer" aria-label={ativo ? `Tempo restante: ${tempo}` : "Código inativo"}>{tempo}</strong><small>Validade de 15 minutos</small></div>
          {erro && <p className="gestor-qr-erro" role="alert">{erro}</p>}
          <button type="button" disabled={gerando} onClick={gerar}>{gerando ? "Gerando QR Code…" : codigo ? "Gerar novo QR Code" : "Gerar QR Code"}</button>
          {gerando && <p className="gestor-qr-aviso" role="status">Gerando código de presença…</p>}
        </div>
      </section>
    </div>
  </div>;
}

