import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Formulario, Campo, Acao } from "../shared/UI.jsx";
import { dataHora } from "../shared/datas.js";
import { useAuth } from "../auth/useAuth.js";
import { api, enviar } from "../../services/api.js";
export default function Documentos() {
  const [pagina, setPagina] = useState(1);
  const q = useConsulta(`/documentos?pagina=${pagina}`, true);
  const presencas = useConsulta("/presencas?pagina=1");
  const { usuario } = useAuth();
  const aqv = ["AQV", "Coordenação"].includes(usuario.perfil);
  async function baixar(d) {
    const blob = await api(`/documentos/${d.id}`, { download: true });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = d.nomeOriginal;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <h1>Atestados e documentos</h1>
      <p>PDF, PNG ou JPEG · máximo 5 MB. Documentos são privados.</p>
      <Consulta consulta={presencas}>
        {(d) => (
          <Formulario
            texto="Enviar documento"
            salvar={async (f) => {
              const arquivo = f.get("arquivo");
              if (!arquivo?.size || arquivo.size > 5 * 1024 * 1024)
                throw new Error("Selecione arquivo de até 5 MB.");
              if (!f.get("historicoId")) f.delete("historicoId");
              await api("/documentos", { method: "POST", body: f });
              q.atualizar();
            }}
          >
            <Campo titulo="Registro de frequência">
              <select name="presencaId" required>
                <option value="">Selecione</option>
                {Array.isArray(d?.items) &&
                  d.items.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} · {p.aluno} · {p.data} · {p.tipo}
                    </option>
                  ))}
              </select>
            </Campo>
            {aqv && (
              <Campo
                titulo="ID do atendimento (preencha somente para anexo sigiloso)"
                name="historicoId"
                type="number"
                min="1"
              />
            )}
            <Campo
              titulo="Arquivo"
              name="arquivo"
              type="file"
              required
              accept=".pdf,.png,.jpg,.jpeg"
            />
          </Formulario>
        )}
      </Consulta>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <Tabela
              colunas={["Arquivo", "Data", "Situação", "Visibilidade", "Ações"]}
              itens={d}
              linha={(doc) => (
                <tr key={doc.id}>
                  <td>{doc.nomeOriginal}</td>
                  <td>{dataHora(doc.enviadoEm)}</td>
                  <td>{doc.status}</td>
                  <td>{doc.sigiloso ? "Sigiloso" : "Justificativa"}</td>
                  <td>
                    <Acao executar={() => baixar(doc)}>Baixar</Acao>
                    {aqv &&
                      !doc.sigiloso &&
                      doc.status === "Em análise" &&
                      [true, false].map((aprovar) => (
                        <Acao
                          key={String(aprovar)}
                          executar={() =>
                            enviar(
                              `/documentos/${doc.id}/analise`,
                              { aprovar, versao: doc.versao },
                              "PUT",
                            )
                          }
                          concluido={q.atualizar}
                        >
                          {aprovar ? "Aprovar" : "Recusar"}
                        </Acao>
                      ))}
                  </td>
                </tr>
              )}
            />
            <div className="acoes">
              <button
                disabled={pagina === 1}
                onClick={() => setPagina((p) => p - 1)}
              >
                Anterior
              </button>
              <span>Página {pagina}</span>
              <button
                disabled={!Array.isArray(d) || d.length < 50}
                onClick={() => setPagina((p) => p + 1)}
              >
                Próxima
              </button>
            </div>
          </>
        )}
      </Consulta>
    </>
  );
}
