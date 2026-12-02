import { useState } from "react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela, Formulario, Campo, Acao } from "../shared/UI.jsx";

import { api, enviar } from "../../services/api.js";
export default function Usuarios() {
  const [pagina, setPagina] = useState(1);
  const q = useConsulta(`/Usuario?pagina=${pagina}`);
  const tipos = useConsulta("/TipoUsuario");
  const [editar, setEditar] = useState(null);
  return (
    <>
      <h1>Administração de usuários</h1>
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
                    <button onClick={() => setEditar(u)}>Editar</button>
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
        <button onClick={() => setEditar(null)}>Cancelar edição</button>
      )}
      <Consulta consulta={tipos}>
        {(d) => (
          <Formulario
            key={editar?.idUsuario || "novo"}
            salvar={async (f) => {
              const dados = {
                nome: f.get("nome"),
                email: f.get("email"),
                tipoUsuario: Number(f.get("tipo")),
                senha: f.get("senha") || null,
                cpf: editar?.cpf || null,
                dataNascimento: editar?.dataNascimento || null,
              };
              await enviar(
                editar ? `/Usuario/${editar.idUsuario}` : "/Usuario",
                dados,
                editar ? "PUT" : "POST",
              );
              q.atualizar();
              setEditar(null);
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
            <Campo
              titulo={editar ? "Nova senha (opcional)" : "Senha inicial"}
              name="senha"
              type="password"
              minLength={10}
              maxLength={128}
              required={!editar}
              autoComplete="new-password"
            />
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
