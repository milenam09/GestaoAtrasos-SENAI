import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Formulario, Campo, CampoSenha, Acao } from "../shared/UI.jsx";

import { api, enviar } from "../../services/api.js";
export default function Usuarios() {
  const [pagina, setPagina] = useState(1);
  const q = useConsulta(`/Usuario?pagina=${pagina}`);
  const tipos = useConsulta("/TipoUsuario");
  const [editar, setEditar] = useState(null);
  const [aviso, setAviso] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  return (
    <>
      <h1>Administração de usuários</h1>
      {aviso && <p role="status" aria-live="polite" className="usuarios-confirmacao">{aviso}</p>}
      <Consulta consulta={q}>
        {(d) => (
          <>
            <Tabela
              colunas={["ID", "Nome", "E-mail", "Perfil", "Ações"]}
              itens={d}
              linha={(u) => (
                <tr key={u.idUsuario}>
                  <td>{u.idUsuario}</td>
                  <td>{u.nome}</td>
                  <td>{u.email}</td>
                  <td>{u.nomeTipo}</td>
                  <td>
                    <button onClick={() => { setEditar(u); setAviso(""); setNovaSenha(""); }}>Editar</button>
                    <Acao
                      executar={() => {
                        if (!window.confirm(`Excluir a conta de ${u.nome}?`))
                          return;
                        return api(`/Usuario/${u.idUsuario}`, {
                          method: "DELETE",
                        });
                      }}
                      concluido={q.atualizar}
                    >
                      Excluir
                    </Acao>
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
      <h2>{editar ? "Editar conta" : "Nova conta"}</h2>
      {editar && (
        <button onClick={() => { setEditar(null); setNovaSenha(""); }}>Cancelar edição</button>
      )}
      <Consulta consulta={tipos}>
        {(d) => (
          <Formulario
            key={editar?.idUsuario || "novo"}
            texto={editar ? "Salvar alterações" : "Criar conta"}
            salvar={async (f) => {
              const senha = String(f.get("senha") || "");
              if (senha && !senha.trim())
                throw new Error("A nova senha não pode conter apenas espaços.");
              if (senha !== String(f.get("confirmacaoSenha") || ""))
                throw new Error("As senhas não conferem. Digite a mesma senha nos dois campos.");
              const dados = {
                nome: f.get("nome"),
                email: f.get("email"),
                tipoUsuario: Number(f.get("tipo")),
                senha: senha || null,
                cpf: editar?.cpf || null,
                dataNascimento: editar?.dataNascimento || null,
              };
              await enviar(
                editar ? `/Usuario/${editar.idUsuario}` : "/Usuario",
                dados,
                editar ? "PUT" : "POST",
              );
              setAviso(editar
                ? senha
                  ? `Senha de ${dados.nome} atualizada com sucesso. O aluno deve entrar novamente usando a nova senha.`
                  : `Dados de ${dados.nome} atualizados. A senha atual foi mantida.`
                : `Conta de ${dados.nome} criada com sucesso.`);
              q.atualizar();
              setEditar(null);
              setNovaSenha("");
            }}
          >
            <Campo
              titulo="Nome"
              name="nome"
              required
              maxLength={100}
              defaultValue={editar?.nome || ""}
            />
            <Campo
              titulo="E-mail"
              name="email"
              type="email"
              required
              maxLength={100}
              defaultValue={editar?.email || ""}
            />
            <CampoSenha
              titulo={editar ? "Nova senha (opcional)" : "Senha inicial"}
              name="senha"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              minLength={10}
              maxLength={128}
              required={!editar}
              autoComplete="new-password"
            />
            <CampoSenha titulo="Confirme a nova senha" name="confirmacaoSenha" minLength={10} maxLength={128} required={Boolean(novaSenha)} autoComplete="new-password" />
            <p className="usuarios-orientacao-senha">
              {editar ? "Preencha a nova senha para alterá-la. Deixe em branco para manter a atual. " : ""}
              Use de 10 a 128 caracteres e clique em {editar ? "Salvar alterações" : "Criar conta"}.
            </p>
            <Campo titulo="Perfil">
              <select
                name="tipo"
                required
                defaultValue={editar?.tipoUsuario || ""}
              >
                <option value="">Selecione</option>
                {Array.isArray(d) &&
                  d.map((t) => (
                    <option key={t.idTipoUsuario} value={t.idTipoUsuario}>
                      {t.nomeTipo}
                    </option>
                  ))}
              </select>
            </Campo>
          </Formulario>
        )}
      </Consulta>
    </>
  );
}
