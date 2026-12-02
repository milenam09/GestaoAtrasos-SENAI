import { useRef, useState } from "react";
import { useAuth } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Formulario, Campo } from "../shared/UI.jsx";
import { Icon } from "../aluno/Visual.jsx";
import { Header, Contato } from "./UI.jsx";
import { enviar } from "../../services/api.js";
export default function PerfilProfessor({ gestor = false }) {
  const { usuario } = useAuth();
  const q = useConsulta("/perfil");
  const turmas = useConsulta(gestor ? "/gestao/turmas" : "/professor/turmas");
  const [foto, setFoto] = useState(null);
  const [erro, setErro] = useState("");
  const input = useRef(null);
  function escolher(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (
      !["image/jpeg", "image/png"].includes(f.type) ||
      f.size > 5 * 1024 * 1024
    ) {
      setErro("Selecione JPG ou PNG de até 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFoto(reader.result);
      setErro("");
    };
    reader.readAsDataURL(f);
  }
  return (
    <>
      <Header
        titulo="Meu perfil"
        subtitulo="Confira seus dados pessoais e personalize suas informações no sistema."
      />
      <section className="professor-perfil professor-quadro">
        <header>
          <span className="professor-foto">
            {foto ? (
              <img src={foto} alt="Prévia da foto" />
            ) : (
              <Icon nome="usuario" size={55} />
            )}
          </span>
          <div>
            <h2>{usuario.nome}</h2>
            <p>{gestor ? "Gestor" : "Professor"}</p>
          </div>
          <button onClick={() => input.current?.click()}>
            <Icon nome="camera" size={22} />
            Editar foto
          </button>
          <input
            className="somente-leitor"
            ref={input}
            type="file"
            accept="image/png,image/jpeg"
            onChange={escolher}
          />
        </header>
        {foto && <p role="status">Prévia da foto nesta sessão.</p>}
        {erro && <p role="alert">{erro}</p>}
        <div className="professor-perfil-colunas">
          <section>
            <h2>Dados pessoais</h2>
            <Consulta consulta={q}>
              {(p) => (
                <dl>
                  {[
                    ["Nome completo", p?.nome, "usuario"],
                    [
                      "Data de nascimento",
                      p?.dataNascimento
                        ? new Date(
                            p.dataNascimento + "T12:00:00",
                          ).toLocaleDateString("pt-BR")
                        : "Não informada",
                      "calendario",
                    ],
                    ["E-mail", p?.email, "arquivo"],
                    ["Telefone", "Não informado", "info"],
                  ].map(([k, v, i]) => (
                    <div key={k}>
                      <Icon nome={i} size={26} />
                      <div>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
              )}
            </Consulta>
          </section>
          <section>
            <h2>{gestor ? "Área de atuação" : "Dados acadêmicos"}</h2>
            <Consulta consulta={turmas}>
              {(d) => {
                const ts = Array.isArray(d?.items) ? d.items : [];
                return (
                  <dl>
                    {[
                      [
                        "Turmas",
                        ts.map((t) => t.sigla).join(", ") ||
                          "Sem turmas vinculadas",
                        "turma",
                      ],
                      [
                        "Turno",
                        [...new Set(ts.map((t) => t.turno))].join(", ") ||
                          "Não informado",
                        "relogio",
                      ],
                      [
                        "Período",
                        [...new Set(ts.map((t) => t.periodo))].join(", ") ||
                          "Não informado",
                        "calendario",
                      ],
                      [
                        "Modelo de ensino",
                        [...new Set(ts.map((t) => t.modeloEnsino))].join(
                          ", ",
                        ) || "Não informado",
                        "arquivo",
                      ],
                    ].map(([k, v, i]) => (
                      <div key={k}>
                        <Icon nome={i} size={26} />
                        <div>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                );
              }}
            </Consulta>
          </section>
        </div>
        <Contato />
      </section>
      <details className="professor-editar-perfil">
        <summary>Editar nome e senha de acesso</summary>
        <Formulario
          salvar={async (f) => {
            await enviar("/perfil", { nome: f.get("nome") }, "PUT");
            q.atualizar();
          }}
        >
          <Campo
            titulo="Nome completo"
            name="nome"
            defaultValue={usuario.nome}
            required
            maxLength={100}
          />
        </Formulario>
        <Formulario
          texto="Alterar senha"
          salvar={async (f) => {
            if (f.get("nova") !== f.get("confirmacao"))
              throw new Error("As senhas não conferem.");
            await enviar(
              "/perfil/senha",
              { senhaAtual: f.get("atual"), novaSenha: f.get("nova") },
              "PUT",
            );
          }}
        >
          <Campo
            titulo="Senha atual"
            type="password"
            name="atual"
            required
            autoComplete="current-password"
          />
          <Campo
            titulo="Nova senha"
            type="password"
            name="nova"
            required
            minLength={10}
            autoComplete="new-password"
          />
          <Campo
            titulo="Confirmação"
            type="password"
            name="confirmacao"
            required
            autoComplete="new-password"
          />
        </Formulario>
      </details>
    </>
  );
}
