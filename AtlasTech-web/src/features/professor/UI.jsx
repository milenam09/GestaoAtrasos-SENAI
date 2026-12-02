import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { Link } from "react-router-dom";
import { useState } from "react";
import { Icon, ModalAluno } from "../aluno/Visual.jsx";
export function Header({ titulo, subtitulo }) {
  const { usuario } = useAuth();
  return (
    <header className="professor-header">
      {usuario.perfil !== "Professor" && (
        <Link
          to={inicioPerfil(usuario.perfil) + "/inicio"}
          aria-label="Voltar ao início"
        >
          <Icon nome="voltar" size={39} />
        </Link>
      )}
      <div>
        <h1>{titulo}</h1>
        <p>{subtitulo}</p>
      </div>
    </header>
  );
}
export function Badge({ valor, tipo }) {
  const cor =
    tipo ||
    {
      Alta: "vermelho",
      Média: "amarelo",
      Baixa: "verde",
      Aberta: "cinza",
      "Em atendimento": "azul",
      "Aguardando família": "amarelo",
      Concluída: "verde",
      "Sem ocorrências": "verde",
    }[valor] ||
    "cinza";
  return (
    <span className={`professor-badge ${cor}`}>
      {valor === "Aberta"
        ? "Pendente"
        : valor === "Em atendimento"
          ? "Andamento"
          : valor}
    </span>
  );
}
export function Paginacao({ dados, mudar }) {
  const total = dados?.total || 0;
  const tamanho = dados?.tamanhoPagina || 5;
  const atual = dados?.pagina || 1;
  const paginas = Math.max(1, Math.ceil(total / tamanho));
  const comeco = Math.max(1, Math.min(atual - 2, paginas - 4));
  return (
    <footer className="professor-paginacao">
      <span>
        Mostrando {total ? (atual - 1) * tamanho + 1 : 0} -{" "}
        {Math.min(atual * tamanho, total)} de {total}
      </span>
      <div>
        <button
          disabled={atual === 1}
          onClick={() => mudar(atual - 1)}
          aria-label="Página anterior"
        >
          ‹
        </button>
        {Array.from({ length: Math.min(5, paginas) }, (_, i) => comeco + i).map(
          (p) => (
            <button
              key={p}
              aria-current={p === atual ? "page" : undefined}
              className={p === atual ? "atual" : ""}
              onClick={() => mudar(p)}
            >
              {p}
            </button>
          ),
        )}
        <button
          disabled={atual === paginas}
          onClick={() => mudar(atual + 1)}
          aria-label="Próxima página"
        >
          ›
        </button>
      </div>
    </footer>
  );
}
export function Busca({ valor, mudar, placeholder }) {
  return (
    <label className="professor-busca">
      <svg
        width="23"
        height="23"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </svg>
      <input
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        aria-label={placeholder}
        placeholder={placeholder}
      />
    </label>
  );
}
export function Avatar({ nome }) {
  const cores = ["#ffcfad", "#e90019", "#ffe990", "#94d37c", "#f8b5c7"];
  const index =
    [...nome].reduce((s, c) => s + c.charCodeAt(0), 0) % cores.length;
  return (
    <span className="professor-avatar" style={{ background: cores[index] }}>
      {nome
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function Contato() {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <footer className="professor-contato">
        <Icon nome="ajuda" />
        <p>
          <strong>Precisa atualizar seus dados?</strong>
          <br />
          Entre em contato com a nossa secretaria da unidade
        </p>
        <button onClick={() => setAberto(true)}>Ver contato</button>
      </footer>
      {aberto && (
        <ModalAluno
          titulo="Secretaria da unidade"
          fechar={() => setAberto(false)}
        >
          <button onClick={() => setAberto(false)}>Fechar ×</button>
          <h2>Secretaria SENAI · Unidade 1.34</h2>
          <p>
            Procure a secretaria da unidade para atualização cadastral. Os
            canais de contato oficiais ainda não foram informados.
          </p>
        </ModalAluno>
      )}
    </>
  );
}
export function Ver({ executar }) {
  return (
    <button
      className="professor-ver"
      onClick={executar}
      aria-label="Ver detalhes"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    </button>
  );
}
