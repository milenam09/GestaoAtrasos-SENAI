import { useState } from "react";
export function Consulta({ consulta, children }) {
  if (consulta.carregando) return <p role="status">Carregando…</p>;
  if (consulta.erro)
    return (
      <div role="alert">
        <p>{consulta.erro}</p>
        <button onClick={consulta.atualizar}>Tentar novamente</button>
      </div>
    );
  return children(consulta.dados);
}
export function Tabela({ colunas, itens, linha }) {
  if (!Array.isArray(itens))
    return <p role="alert">A lista recebida é inválida.</p>;
  return (
    <div className="tabela">
      <table>
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {itens.length ? (
            itens.map(linha)
          ) : (
            <tr>
              <td colSpan={colunas.length}>Nenhum registro encontrado.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
export function Acao({ executar, children, concluido }) {
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  return (
    <span className="acao">
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setErro("");
          try {
            await executar();
            concluido?.();
          } catch (e) {
            setErro(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Aguarde…" : children}
      </button>
      {erro && <span role="alert">{erro}</span>}
    </span>
  );
}
export function Formulario({ salvar, children, texto = "Salvar" }) {
  const [busy, setBusy] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState(false);
  return (
    <form
      className="formulario"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        setMensagem("");
        try {
          await salvar(new FormData(form));
          setErro(false);
          setMensagem("Operação concluída.");
        } catch (error) {
          setErro(true);
          setMensagem(error.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        {children}
        <button type="submit">{busy ? "Aguarde…" : texto}</button>
      </fieldset>
      {mensagem && <p role={erro ? "alert" : "status"}>{mensagem}</p>}
    </form>
  );
}
export function Campo({ titulo, name, children, ...props }) {
  return (
    <label>
      {titulo}
      {children || <input name={name} {...props} />}
    </label>
  );
}

export function CampoSenha({ titulo, name, ...props }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <label>
      {titulo}
      <span className="campo-senha">
        <input name={name} type={visivel ? "text" : "password"} aria-label={titulo} autoCapitalize="none" autoCorrect="off" spellCheck={false} {...props} />
        <button type="button" aria-label={`${visivel ? "Ocultar" : "Mostrar"} ${titulo.toLowerCase()}`} aria-pressed={visivel} onClick={() => setVisivel(!visivel)}>
          {visivel ? "Ocultar" : "Mostrar"}
        </button>
      </span>
    </label>
  );
}
