import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { enviar } from "../../services/api.js";
import { Cabecalho, Icon } from "./Visual.jsx";
import { useFluxoAtraso } from "./useFluxoAtraso.js";
import { linkChegada, rotaChegada, tokenLido } from "./qrChegada.js";
export default function LerQrAluno() {
  const [camera, setCamera] = useState(false);
  const [erro, setErro] = useState("");
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("qr");
  const validando = Boolean(token);
  const requisicao = useRef(null);
  const navigate = useNavigate();
  const { iniciar, limpar } = useFluxoAtraso();
  useEffect(() => { limpar(); }, [limpar]);
  useEffect(() => {
    if (!token) {
      requisicao.current = null;
      return;
    }
    let ativo = true;
    if (requisicao.current?.token !== token) {
      requisicao.current = { token, resultado: enviar("/chegadas", { token, motivo: "" }) };
    }
    requisicao.current.resultado
      .then((registro) => {
        if (!ativo) return;
        iniciar(registro);
        navigate("/aluno/registrar-atraso", { replace: true });
      })
      .catch((e) => {
        if (!ativo) return;
        setErro(e.message);
        navigate(rotaChegada, { replace: true });
      });
    return () => { ativo = false; };
  }, [token, navigate, iniciar]);
  useEffect(() => {
    if (!camera || validando) return undefined;
    let ativo = true;
    let processado = false;
    let iniciou = false;
    const leitor = new Html5Qrcode("camera-aluno", {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      useBarCodeDetectorIfSupported: false,
      verbose: false,
    });
    const start = leitor
      .start(
        { facingMode: "environment" },
        { fps: 12 },
        (valor) => {
          if (!ativo || processado) return;
          const lido = tokenLido(valor);
          if (!lido) {
            setErro("Este QR Code não contém um código de entrada reconhecido. Gere um novo na tela Gerar QR Code do gestor e tente novamente.");
            return;
          }
          processado = true;
          setErro("");
          setCamera(false);
          navigate({ pathname: rotaChegada, hash: linkChegada(lido).hash }, { replace: true });
        },
        () => {},
      )
      .then(() => {
        iniciou = true;
      })
      .catch((error) => {
        if (ativo) {
          const detalhe = String(error?.name || error);
          setErro(/NotAllowed|PermissionDenied|Permission denied/i.test(detalhe)
            ? "A câmera foi bloqueada. Permita o acesso à câmera nas configurações deste site e toque em Abrir câmera novamente."
            : /NotFound|DevicesNotFound/i.test(detalhe)
              ? "Nenhuma câmera foi encontrada. Abra o link no navegador do celular."
              : "Não foi possível abrir a câmera. Feche outros aplicativos que usam a câmera e abra este link no Safari ou Chrome por HTTPS.");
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
  }, [camera, validando, navigate]);
  return (
    <div className="aluno-leitor aluno-tela-padrao">
      <Cabecalho
        titulo="Registrar Atraso"
        subtitulo="Leia o QR Code da entrada para continuar e informar o motivo do seu atraso."
      />
      <section className="aluno-leitor-quadro">
        <QrDecorativo />
        <h2>Escaneie o QR Code</h2>
        <p className="aluno-leitor-instrucao">
          Aponte a câmera do seu celular para o QR Code <br />
          disponibilizado na entrada da unidade
        </p>
        <div className={"aluno-camera" + (camera ? " ativa" : "")}>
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
        {(camera || validando) && <p className="aluno-camera-status" role="status">{validando ? "QR Code reconhecido. Validando sua entrada…" : "Câmera ligada. Enquadre o QR Code inteiro e mantenha o celular parado por alguns instantes."}</p>}
        <button
          className="aluno-camera-botao"
          disabled={validando}
          onClick={() => {
            if (!window.isSecureContext) {
              setErro("Para usar a câmera no celular, abra o sistema pelo endereço HTTPS fornecido pela escola.");
              return;
            }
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
