import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Cabecalho, Icon } from "./Visual.jsx";
import { api, enviar } from "../../services/api.js";
import { useFluxoAtraso } from "./useFluxoAtraso.js";
export default function FormularioAtraso() {
  const navigate = useNavigate();
  const { presenca, limpar } = useFluxoAtraso();
  const [descricao, setDescricao] = useState("");
  const [motivo, setMotivo] = useState("");
  const [arquivo, setArquivo] = useState(null);
  const [erro, setErro] = useState("");
  const [busy, setBusy] = useState(false);
  const motivos = [
    "Transporte público",
    "Problemas pessoais",
    "Problemas de saúde",
    "Problemas familiares",
    "Outros",
  ];
  function escolher(f) {
    if (
      f &&
      (!["application/pdf", "image/jpeg", "image/png"].includes(f.type) ||
        f.size > 5 * 1024 * 1024)
    ) {
      setArquivo(null);
      setErro("Selecione PDF, JPG ou PNG de até 5 MB.");
      return;
    }
    setArquivo(f || null);
    setErro("");
  }
  if (!presenca?.id)
    return <Navigate to="/aluno/registrar-chegada" replace />;
  return (
    <div className="aluno-formulario-pagina aluno-tela-padrao">
      <Cabecalho
        titulo="Registrar Atraso"
        subtitulo="Preencha as informações abaixo para registrar seu atraso."
      />
      <form
        className="aluno-formulario aluno-painel"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!presenca?.id) return;
          setBusy(true);
          setErro("");
          try {
            await enviar(
              `/presencas/${presenca.id}/motivo`,
              { motivo: [motivo, descricao.trim()].filter(Boolean).join(": ") },
              "PUT",
            );
            if (arquivo) {
              const f = new FormData();
              f.append("presencaId", presenca.id);
              f.append("arquivo", arquivo);
              await api("/documentos", { method: "POST", body: f });
            }
            limpar();
            navigate("/aluno/presencas", { replace: true });
          } catch (error) {
            setErro(error.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy || !presenca?.id}>
          <section>
            <header>
              <span>1</span>
              <div>
                <h2>Motivos do atraso</h2>
                <p>Selecione o motivo que justifica seu atraso</p>
              </div>
            </header>
            <label>
              Motivo
              <select
                required
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  setDescricao((valor) => valor.slice(0, Math.max(0, 498 - e.target.value.length)));
                }}
              >
                <option value="">Selecione o motivo do atraso</option>
                {motivos.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <p className="aluno-formulario-aviso">
              <Icon nome="info" size={20} />
              Caso o motivo não esteja na lista, procure a AQV para melhores
              orientações
            </p>
          </section>
          <section>
            <header>
              <span>2</span>
              <div>
                <h2>Descrição</h2>
                <p>Se desejar explique melhor o que aconteceu.</p>
              </div>
            </header>
            <label>
              <span className="somente-leitor">Descrição do atraso</span>
              <textarea
                placeholder="Digite aqui..."
                value={descricao}
                maxLength={Math.max(0, 498 - motivo.length)}
                onChange={(e) => setDescricao(e.target.value)}
              />
            </label>
            <small className="aluno-contador">
              {motivo.length + (descricao ? descricao.length + 2 : 0)}/500
            </small>
          </section>
          <section>
            <header>
              <span>3</span>
              <div>
                <h2>Comprovação</h2>
                <p>
                  Se tiver atestado, documento ou imagem que justifique o
                  atraso, anexe aqui
                </p>
              </div>
            </header>
            <label
              className="aluno-upload"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                escolher(e.dataTransfer.files?.[0]);
              }}
            >
              <Icon nome="upload" size={42} />
              <strong>
                {arquivo?.name ||
                  "Arraste um arquivo ou clique aqui para selecionar"}
              </strong>
              <small>PDF, JPG ou PNG · até 5 MB</small>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => escolher(e.target.files?.[0])}
              />
            </label>
          </section>
          <div className="aluno-toolbar">
            <button type="submit">
              {busy ? "Registrando..." : "Registrar atraso"}
            </button>
          </div>
        </fieldset>
        {erro && <p role="alert">{erro}</p>}
      </form>
    </div>
  );
}
