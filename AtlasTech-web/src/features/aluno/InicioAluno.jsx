import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { Icon } from "./Visual.jsx";
import banner from "../../assets/banner.png";
import "./inicio.css";

function numero(valor) {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0
    ? valor
    : null;
}
function texto(valor, padrao = "Não informado") {
  return typeof valor === "string" && valor.trim() ? valor : padrao;
}
function BannerInicio() {
  return (
    <div className="inicio-aluno-banner">
      <img
        src={banner}
        alt="Seu futuro começa com o seu esforço de hoje. SENAI."
      />
    </div>
  );
}
function CarregandoInicio() {
  return (
    <div
      className="inicio-aluno-grade inicio-aluno-carregando"
      role="status"
      aria-label="Carregando resumo do aluno"
    >
      <BannerInicio />
      <div className="inicio-aluno-cartao inicio-aluno-ocorrencias">
        Carregando seus dados…
      </div>
      {["turma", "presenca", "lembrete"].map((item) => (
        <div
          key={item}
          className={"inicio-aluno-cartao inicio-aluno-" + item}
          aria-hidden="true"
        >
          <span />
        </div>
      ))}
    </div>
  );
}
function PainelInicio({ resumo }) {
  const matricula =
    resumo.matricula &&
    typeof resumo.matricula === "object" &&
    !Array.isArray(resumo.matricula)
      ? resumo.matricula
      : null;
  const percentual = numero(resumo.percentualPresenca);
  const presenca = percentual === null ? null : Math.min(100, percentual);
  const atrasos = numero(resumo.totalAtrasos);
  const ordens = numero(resumo.ordensAbertas);
  return (
    <div className="inicio-aluno-grade">
      <BannerInicio />
      <Link
        className="inicio-aluno-cartao inicio-aluno-ocorrencias"
        to="/aluno/ocorrencias"
      >
        <h2>
          <span className="inicio-aluno-sino">
            <Icon nome="sino" size={26} />
          </span>
          Últimas ocorrências!
        </h2>
        <div className="inicio-aluno-ocorrencias-total">
          <Icon nome="calendario" size={40} />
          <strong>{ordens ?? "—"}</strong>
          <p>
            {ordens === 1 ? "ocorrência em aberto!" : "ocorrências em aberto!"}
          </p>
        </div>
      </Link>
      <section className="inicio-aluno-cartao inicio-aluno-turma">
        <h2>
          <Icon nome="turma" size={32} />
          Turma
        </h2>
        <p className="inicio-aluno-turma-nome">
          {matricula
            ? [texto(matricula.turma, ""), texto(matricula.curso, "")]
                .filter(Boolean)
                .join(" - ") || "Turma não informada"
            : "Ainda não vinculado a uma turma."}
        </p>
        <div className="inicio-aluno-turma-dados">
          <p>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="m1 8 11-5 11 5-11 5ZM5 12v6c5 3 9 3 14 0v-6l-7 3Z" />
              <path d="M22 9v11" stroke="currentColor" strokeWidth="2" />
            </svg>
            <span>Turno – {texto(matricula?.turno)}</span>
          </p>
          <p>
            <Icon nome="calendario" size={24} />
            <span>Período – {texto(matricula?.periodo)}</span>
          </p>
        </div>
      </section>
      <section className="inicio-aluno-cartao inicio-aluno-presenca">
        <h2>
          <Icon nome="relogio" size={34} />
          Presença
        </h2>
        <div className="inicio-aluno-presenca-valores">
          <div
            className="inicio-aluno-circulo"
            role="img"
            aria-label={
              presenca === null
                ? "Frequência ainda sem registros"
                : "Presença registrada: " + presenca + "%"
            }
            style={{ "--presenca": (presenca ?? 0) + "%" }}
          >
            <span>{presenca === null ? "—" : presenca + "%"}</span>
          </div>
          <strong>
            {atrasos ?? "—"} {atrasos === 1 ? "Atraso" : "Atrasos"}
          </strong>
        </div>
      </section>
      <Link
        className="inicio-aluno-cartao inicio-aluno-lembrete"
        to="/aluno/perfil"
      >
        <Icon nome="sino" size={34} />
        <h2>Mantenha seu cadastro sempre atualizado!</h2>
        <p>
          Assim, conseguimos te avisar sobre eventuais comunicações importantes!
        </p>
      </Link>
    </div>
  );
}

export default function InicioAluno() {
  const { usuario } = useAuth();
  const q = useConsulta("/aluno/resumo", true);
  const consulta = {
    ...q,
    erro:
      q.erro ||
      (!q.carregando &&
      (!q.dados || typeof q.dados !== "object" || Array.isArray(q.dados))
        ? "Não foi possível carregar o resumo do aluno. Tente novamente."
        : ""),
  };
  const primeiroNome = texto(usuario?.nome, "Aluno").trim().split(/\s+/)[0];
  return (
    <div className="aluno-inicio aluno-inicio-novo">
      <header className="inicio-aluno-cabecalho aluno-cabecalho-padrao">
        <h1>Olá, {primeiroNome}!</h1>
        <p>Que bom ter você por aqui!</p>
      </header>
      {q.carregando ? (
        <CarregandoInicio />
      ) : (
        <Consulta consulta={consulta}>
          {(r) => <PainelInicio resumo={r} />}
        </Consulta>
      )}
      <section
        className="inicio-aluno-acessos"
        aria-labelledby="inicio-acesso-titulo"
      >
        <h2 id="inicio-acesso-titulo">
          <svg
            width="24"
            height="30"
            viewBox="0 0 24 30"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M9 1H21L14 12h8L7 29l4-15H2Z" />
          </svg>
          Acesso Rápido!
        </h2>
        <nav aria-label="Acesso rápido do aluno">
          {[
            ["registrar-chegada", "Registrar Atraso", "calendario"],
            ["presencas", "Meus Atrasos", "arquivo"],
            ["documentos", "Atestados", "ocorrencias"],
            ["perfil", "Perfil", "usuario"],
          ].map(([rota, titulo, icone]) => (
            <Link key={rota} to={"/aluno/" + rota}>
              <Icon nome={icone} size={30} />
              <span>{titulo}</span>
              <svg
                className="inicio-aluno-chevron"
                width="12"
                height="18"
                viewBox="0 0 12 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m3 2 7 7-7 7" />
              </svg>
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
