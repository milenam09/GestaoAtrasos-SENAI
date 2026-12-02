import { useEffect, useRef } from "react";

export function Icon({ nome, size = 32, ...props }) {
  const paths = {
    check: "M8 12l3 3 5-6M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    inicio: "M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10",
    qr: "M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h-2zM19 19h2v2h-2zM15 19h2M19 13v3h2M11 3v8H3M11 15v6",
    relogio: "M12 8v5l4 3M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    ocorrencias:
      "M8 4H5a2 2 0 0 0-2 2v15h18V6a2 2 0 0 0-2-2h-3M8 2h8v4H8zM7 11h10M7 15h10M7 19h10",
    arquivo: "M5 2h9l5 5v15H5zM14 2v6h5",
    usuario: "M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 22v-3c0-7 18-7 18 0v3Z",
    sair: "M9 3H3v18h6M8 12h14M17 7l5 5-5 5",
    voltar: "M10 4 2 12l8 8M3 12h19",
    calendario: "M3 6h18v15H3zM3 11h18M7 3v5M17 3v5",
    turma: "M5 3h16v14H5zM2 7v14h15M15 17v-5h6",
    sino: "M5 17h14l-2-4V8a5 5 0 0 0-10 0v5zM10 21h4",
    aviso: "M12 3 1 21h22ZM12 9v5M12 17v1",
    upload:
      "M8 17H5a4 4 0 0 1-1-8 8 8 0 0 1 15-2 5 5 0 0 1 0 10h-3M12 22V9M7 14l5-5 5 5",
    camera: "M2 7h5l2-4h6l2 4h5v14H2zM17 13a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
    mais: "M12 3v18M3 12h18",
    seta: "M3 12h18M16 7l5 5-5 5",
    ajuda:
      "M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 18h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    info: "M12 10v7M12 6h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={nome === "usuario" || nome === "inicio" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[nome] || paths.arquivo} />
    </svg>
  );
}
export function Cabecalho({ titulo, subtitulo }) {
  return (
    <header className="aluno-cabecalho aluno-cabecalho-padrao">
      <div>
        <h1>{titulo}</h1>
        <p>{subtitulo}</p>
      </div>
    </header>
  );
}
export function Status({ valor }) {
  const cor = [
    "Concluída",
    "Concluído",
    "Aprovado",
    "Liberado",
    "Regular",
  ].includes(valor)
    ? "verde"
    : [
          "Em atendimento",
          "Em andamento",
          "Aguardando família",
          "Em análise",
        ].includes(valor)
      ? "amarelo"
      : ["Retido", "Recusado", "Em alerta", "Encerrada"].includes(valor)
        ? "vermelho"
        : "azul";
  return <span className={`aluno-status ${cor}`}>{valor}</span>;
}
export function Mais({ onClick, children = "Ver todo o histórico" }) {
  return (
    <button className="aluno-mais" onClick={onClick}>
      {children}
      <Icon nome="seta" size={24} />
    </button>
  );
}

export function ModalAluno({ titulo, fechar, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="aluno-modal"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        fechar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) fechar();
      }}
    >
      {children}
    </dialog>
  );
}
