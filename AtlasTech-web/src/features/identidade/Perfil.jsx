import { useAuth } from "../auth/useAuth.js";
import { Campo, Formulario } from "../shared/UI.jsx";

import { enviar } from "../../services/api.js";
export default function Perfil() {
  const { usuario } = useAuth();
  return (
    <>
      <h1>Meu perfil</h1>
      <p>
        {usuario.email} · {usuario.perfil}
      </p>
      <Formulario
        salvar={(f) => enviar("/perfil", { nome: f.get("nome") }, "PUT")}
      >
        <Campo
          titulo="Nome"
          name="nome"
          defaultValue={usuario.nome}
          required
          maxLength={100}
        />
      </Formulario>
      <h2>Alterar senha</h2>
      <Formulario
        salvar={async (f) => {
          if (f.get("novaSenha") !== f.get("confirmacao"))
            throw new Error("As senhas não conferem.");
          await enviar(
            "/perfil/senha",
            { senhaAtual: f.get("senhaAtual"), novaSenha: f.get("novaSenha") },
            "PUT",
          );
        }}
      >
        <Campo
          titulo="Senha atual"
          name="senhaAtual"
          type="password"
          autoComplete="current-password"
          required
        />
        <Campo
          titulo="Nova senha"
          name="novaSenha"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          required
        />
        <Campo
          titulo="Confirme a nova senha"
          name="confirmacao"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </Formulario>
    </>
  );
}
