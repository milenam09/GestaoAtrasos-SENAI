import { useRef, useState } from "react";
import { useAuth } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Formulario, Campo } from "../shared/UI.jsx";
import { Icon, ModalAluno } from "./Visual.jsx";
import { enviar } from "../../services/api.js";
import "./perfil.css";

function IconePerfil({ nome, size = 40 }) {
  if (nome === "pessoas")
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 56"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="24" cy="15" r="13" />
        <path d="M1 51v-5c0-20 46-20 46 0v5Z" />
        <path d="M42 4a12 12 0 0 1 0 24 17 17 0 0 0-6-2 16 16 0 0 0 0-21 12 12 0 0 1 6-1ZM46 32c12 1 17 7 17 15v3H51v-5a22 22 0 0 0-5-13Z" />
      </svg>
    );
  if (nome === "formacao")
    return (
      <svg width={size} height={size} viewBox="0 0 64 56" aria-hidden="true">
        <path d="m1 17 31-13 31 13-31 13Z" fill="currentColor" />
        <path d="M13 26v15c12 9 26 9 38 0V26L32 34Z" fill="currentColor" />
        <path d="M60 20v25" stroke="currentColor" strokeWidth="4" />
        <circle cx="60" cy="48" r="4" fill="currentColor" />
      </svg>
    );
  const paths = {
    email: "M2 4h20v16H2zM2 5l10 9L22 5",
    telefone: "M5 2 2 5c0 9 8 17 17 17l3-3-5-5-3 3c-3-1-6-4-7-7l3-3Z",
    escola: "M2 8 12 3l10 5ZM4 20h16M2 23h20M5 11v6M10 11v6M15 11v6M20 11v6",
    turno:
      "M3 9a9 9 0 0 1 16-5l2 3M21 2v5h-5M21 15a9 9 0 0 1-16 5l-2-3M3 22v-5h5",
    periodo: "M3 5h18v17H3ZM3 10h18M7 2v5M17 2v5M7 15l3 3 7-6",
    livro:
      "M12 4C8 1 4 1 1 3v17c4-2 8-2 11 1 3-3 7-3 11-1V3c-3-2-7-2-11 1ZM12 4v17",
  };
  if (!paths[nome]) return <Icon nome={nome} size={size} />;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={nome === "turno" ? 2.6 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[nome]} />
    </svg>
  );
}
function nascimento(valor) {
  if (!valor) return "Não informada";
  const data = new Date(valor + "T12:00:00");
  return Number.isNaN(data.getTime())
    ? "Não informada"
    : data.toLocaleDateString("pt-BR");
}
function consultaValida(consulta) {
  return {
    ...consulta,
    erro:
      consulta.erro ||
      (!consulta.carregando &&
      (!consulta.dados ||
        typeof consulta.dados !== "object" ||
        Array.isArray(consulta.dados))
        ? "Não foi possível carregar os dados do perfil. Tente novamente."
        : ""),
  };
}
function DadosPerfil({ itens }) {
  return (
    <dl>
      {itens.map(([titulo, valor, icone]) => (
        <div className="perfil-aluno-dado" key={titulo}>
          <IconePerfil nome={icone} />
          <div>
            <dt>{titulo}</dt>
            <dd>{valor || "Não informado"}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export default function PerfilAluno() {
  const { usuario } = useAuth();
  const perfil = useConsulta("/perfil");
  const resumo = useConsulta("/aluno/resumo");
  const [foto, setFoto] = useState(null);
  const [erro, setErro] = useState("");
  const [contato, setContato] = useState(false);
  const input = useRef(null);
  const nome =
    typeof perfil.dados?.nome === "string" ? perfil.dados.nome : usuario.nome;
  function selecionar(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (
      !["image/png", "image/jpeg"].includes(arquivo.type) ||
      arquivo.size > 5 * 1024 * 1024
    ) {
      setErro("Selecione JPG ou PNG de até 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFoto(reader.result);
      setErro("");
    };
    reader.onerror = () =>
      setErro("Não foi possível abrir a imagem. Selecione outro arquivo.");
    reader.readAsDataURL(arquivo);
  }
  return (
    <div className="aluno-perfil aluno-perfil-novo">
      <header className="perfil-aluno-cabecalho aluno-cabecalho-padrao">
        <h1>Meu perfil</h1>
        <p>
          Confira seus dados pessoais e personalize suas informações no sistema.
        </p>
      </header>
      <section
        className="perfil-aluno-identidade"
        aria-label="Identificação do aluno"
      >
        <span className="perfil-aluno-foto">
          {foto ? (
            <img
              src={foto}
              alt="Prévia da foto do perfil"
              onError={() => {
                setFoto(null);
                setErro(
                  "Não foi possível exibir a imagem. Selecione outro JPG ou PNG.",
                );
              }}
            />
          ) : (
            <Icon nome="usuario" size={92} />
          )}
        </span>
        <div className="perfil-aluno-nome">
          <h2>{nome}</h2>
          <p>Aluno</p>
        </div>
        <button
          className="perfil-aluno-editar-foto"
          onClick={() => input.current?.click()}
        >
          <Icon nome="camera" size={34} />
          Editar foto
        </button>
        <input
          className="somente-leitor"
          ref={input}
          type="file"
          aria-label="Selecionar foto do perfil"
          accept="image/jpeg,image/png"
          onChange={selecionar}
        />
      </section>
      {foto && (
        <p className="perfil-aluno-aviso" role="status">
          Prévia da foto nesta sessão.
        </p>
      )}
      {erro && (
        <p className="perfil-aluno-aviso" role="alert">
          {erro}
        </p>
      )}
      <div className="perfil-aluno-colunas">
        <section
          className="perfil-aluno-cartao"
          aria-labelledby="perfil-dados-pessoais"
        >
          <h2 id="perfil-dados-pessoais">
            <IconePerfil nome="pessoas" size={64} />
            Dados pessoais
          </h2>
          <Consulta consulta={consultaValida(perfil)}>
            {(p) => (
              <DadosPerfil
                itens={[
                  ["Nome completo", p.nome, "usuario"],
                  [
                    "Data de nascimento",
                    nascimento(p.dataNascimento),
                    "calendario",
                  ],
                  ["Email", p.email, "email"],
                  ["Telefone", p.telefone || "Não informado", "telefone"],
                ]}
              />
            )}
          </Consulta>
        </section>
        <section
          className="perfil-aluno-cartao"
          aria-labelledby="perfil-dados-academicos"
        >
          <h2 id="perfil-dados-academicos">
            <IconePerfil nome="formacao" size={68} />
            Dados acadêmicos
          </h2>
          <Consulta consulta={consultaValida(resumo)}>
            {(r) => {
              const m =
                r.matricula &&
                typeof r.matricula === "object" &&
                !Array.isArray(r.matricula)
                  ? r.matricula
                  : null;
              return (
                <DadosPerfil
                  itens={[
                    [
                      "Turma",
                      m
                        ? [m.turma, m.curso].filter(Boolean).join(" - ")
                        : "Sem matrícula vigente",
                      "escola",
                    ],
                    ["Turno", m?.turno, "turno"],
                    [
                      "Período",
                      m ? (
                        <span className="perfil-aluno-periodo">
                          {m.periodo && <span>{m.periodo}</span>}
                          <span className="perfil-aluno-ativo">
                            <i aria-hidden="true" />
                            Ativo
                          </span>
                        </span>
                      ) : (
                        "Não informado"
                      ),
                      "periodo",
                    ],
                    ["Modelo de ensino", m?.modeloEnsino, "livro"],
                  ]}
                />
              );
            }}
          </Consulta>
        </section>
      </div>
      <footer className="perfil-aluno-contato">
        <Icon nome="ajuda" size={66} />
        <p>
          <strong>Precisa atualizar seus dados?</strong>
          <span>Entre em contato com a nossa secretaria da unidade.</span>
        </p>
        <button onClick={() => setContato(true)}>
          <IconePerfil nome="email" size={32} />
          Ver contato
        </button>
      </footer>
      {contato && (
        <ModalAluno
          titulo="Contato da secretaria"
          fechar={() => setContato(false)}
        >
          <button autoFocus onClick={() => setContato(false)}>
            Fechar ×
          </button>
          <h2>Secretaria SENAI · Unidade 1.34</h2>
          <p>
            Procure a secretaria da unidade para atualizar seus dados pessoais.
            Os canais oficiais de telefone e e-mail ainda não foram cadastrados
            no sistema.
          </p>
        </ModalAluno>
      )}
      <details className="aluno-configuracoes perfil-aluno-configuracoes">
        <summary>Editar nome e senha de acesso</summary>
        <Formulario
          salvar={async (f) => {
            await enviar("/perfil", { nome: f.get("nome") }, "PUT");
            perfil.atualizar();
          }}
        >
          <Campo
            titulo="Nome"
            name="nome"
            defaultValue={nome}
            required
            maxLength={100}
          />
        </Formulario>
        <Formulario
          texto="Alterar senha"
          salvar={async (f) => {
            if (f.get("senha") !== f.get("confirmacao"))
              throw new Error("As senhas não conferem.");
            await enviar(
              "/perfil/senha",
              { senhaAtual: f.get("atual"), novaSenha: f.get("senha") },
              "PUT",
            );
          }}
        >
          <Campo
            titulo="Senha atual"
            name="atual"
            type="password"
            autoComplete="current-password"
            required
          />
          <Campo
            titulo="Nova senha"
            name="senha"
            type="password"
            minLength={10}
            required
            autoComplete="new-password"
          />
          <Campo
            titulo="Confirme a nova senha"
            name="confirmacao"
            type="password"
            required
            autoComplete="new-password"
          />
        </Formulario>
      </details>
    </div>
  );
}
