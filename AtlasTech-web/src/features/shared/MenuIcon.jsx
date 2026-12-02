import { Icon } from "../aluno/Visual.jsx";
export function MenuIcon({ nome }) {
  if (nome === "formacao")
    return (
      <svg
        width="38"
        height="38"
        viewBox="0 0 32 32"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="m2 7 14-6 14 6-14 6ZM8 12v7c5 4 11 4 16 0v-7l-8 4ZM3 21l12 5v6L3 27ZM17 26l12-5v6l-12 5Z" />
      </svg>
    );
  if (nome === "grupos")
    return (
      <svg
        width="38"
        height="38"
        viewBox="0 0 32 28"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="16" cy="6" r="5" />
        <circle cx="5" cy="8" r="4" />
        <circle cx="27" cy="8" r="4" />
        <path d="M7 27v-5c0-12 18-12 18 0v5ZM0 22v-3c0-6 7-7 11-4-4 2-6 5-6 9H0ZM32 22v-3c0-6-7-7-11-4 4 2 6 5 6 9h5Z" />
      </svg>
    );
  if (nome === "graduacao")
    return (
      <svg
        width="38"
        height="38"
        viewBox="0 0 32 28"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="m1 8 15-7 15 7-15 7ZM7 14v7c5 4 13 4 18 0v-7l-9 4Z" />
        <path d="M30 10v15" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="30" cy="25" r="2" />
      </svg>
    );
  if (nome === "relatorios")
    return (
      <svg
        width="38"
        height="38"
        viewBox="0 0 26 26"
        fill="currentColor"
        aria-hidden="true"
      >
        <rect x="2" y="13" width="5" height="11" rx="1.5" />
        <rect x="10" y="7" width="5" height="17" rx="1.5" />
        <rect x="18" y="2" width="5" height="22" rx="1.5" />
      </svg>
    );
  const paths = {
    qrcode:
      "M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h-2zM19 19h2v2h-2zM15 19h2M19 13v3h2M11 3v8H3M11 15v6",
    inicio: "M2 11 12 3l10 8M5 10v11h5v-7h4v7h5V10",
    arquivo: "M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h8",
    turma:
      "M8 3h13v15H11M15 18v3M12 21h7M8 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0M1 22v-5c0-4 8-4 8 0v5Z",
    qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    ocorrencias:
      "M8 4H5a2 2 0 0 0-2 2v15h18V6a2 2 0 0 0-2-2h-3M8 2h8v4H8zM7 11h.01M11 11h6M7 15h.01M11 15h6M7 19h.01M11 19h6",
    calendario:
      "M3 5h18v16H3zM3 10h18M7 2v5M17 2v5M7 14h1M12 14h1M17 14h1M7 18h1M12 18h1",
    sair: "M10 3H3v18h7M9 12h13M17 7l5 5-5 5",
  };
  if (!paths[nome]) return <Icon nome={nome} size={38} />;
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[nome]} />
    </svg>
  );
}
