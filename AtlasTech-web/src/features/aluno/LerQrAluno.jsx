import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { enviar } from "../../services/api.js";
import { Cabecalho, Icon } from "./Visual.jsx";
export default function LerQrAluno() {
  const [camera, setCamera] = useState(false);
  const [erro, setErro] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    if (!camera) return undefined;
    let ativo = true;
    let processado = false;
    let iniciou = false;
    const leitor = new Html5Qrcode("camera-aluno");
    const start = leitor
      .start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (width, height) => {
            const side = Math.max(
              60,
              Math.floor(Math.min(width, height) * 0.7),
            );
            return { width: side, height: side };
          },
        },
        async (token) => {
          if (!ativo || processado) return;
          processado = true;
          try {
            const registro = await enviar("/chegadas", { token, motivo: "" });
            if (ativo)
              navigate("/aluno/registrar-atraso", {
                state: { presenca: registro },
              });
          } catch (e) {
            if (ativo) {
              setErro(e.message);
              setCamera(false);
            }
          }
        },
        () => {},
      )
      .then(() => {
        iniciou = true;
      })
      .catch(() => {
        if (ativo) {
          setErro(
            "Não foi possível acessar a câmera. Confira a permissão e utilize HTTPS no celular.",
          );
          setCamera(false);
        }
      });
    return () => {
      ativo = false;
      start.finally(async () => {
        if (iniciou)
          try {
            await leitor.stop();
          } catch {
            /* A câmera já está parada. */
          }
        try {
          leitor.clear();
        } catch {
          /* Elemento já desmontado. */
        }
      });
    };
  }, [camera, navigate]);
  return (
    <div className="aluno-leitor aluno-tela-padrao">
      <Cabecalho
        titulo="Registrar Atraso"
        subtitulo="Preencha os dados e informe o motivo do atraso para registrar a ocorrência."
      />
      <section className="aluno-leitor-quadro">
        <QrDecorativo />
        <h2>Escaneie o QR Code</h2>
        <p className="aluno-leitor-instrucao">
          Aponte a câmera do seu celular para o QR Code <br />
          disponibilizado na entrada da unidade
        </p>
        <div className="aluno-camera">
          {camera ? (
            <div id="camera-aluno" />
          ) : (
            <div className="aluno-camera-placeholder">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M2 2h20v20H2zM7 2v20M12 2v20M17 2v20M2 7h20M2 12h20M2 17h20" />
              </svg>
              <span>
                <i className="aluno-camera-led" />
                Câmera desligada
              </span>
            </div>
          )}
        </div>
        <button
          className="aluno-camera-botao"
          onClick={() => {
            setErro("");
            setCamera((v) => !v);
          }}
        >
          <Icon nome="camera" size={20} />
          {camera ? "Fechar câmera" : "Abrir câmera"}
        </button>
        {erro && <p role="alert">{erro}</p>}
        <p className="aluno-leitor-aviso">
          <Icon nome="info" size={25} />O QR Code é atualizado periodicamente e
          só pode <br />
          ser utilizado durante o horário de entrada
        </p>
        <div className="aluno-info">
          <Icon nome="info" size={36} />
          <p>
            <strong>Importante</strong>
            <br />O registro da chegada só é válido dentro do horário da sua
            turma.
          </p>
        </div>
      </section>
    </div>
  );
}

function QrDecorativo() {
  return (
    <svg
      width="80"
      height="80"
      viewBox="0 0 96 96"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fill="#ed0011"
        d="M4 31V4h27v8H12v19ZM65 4h27v27h-8V12H65ZM4 65h8v19h19v8H4ZM84 65h8v27H65v-8h19Z"
      />
      <path
        fillRule="evenodd"
        d="M20 20h19v19H20Zm5 5v9h9v-9ZM57 20h19v19H57Zm5 5v9h9v-9ZM20 57h19v19H20Zm5 5v9h9v-9Z"
      />
      <path d="M44 20h8v24h12v8H52v12h-8V44H32v-8h12ZM64 44h12v20H64ZM44 68h12v12H44ZM68 72h12v8H68Z" />
    </svg>
  );
}
