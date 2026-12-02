import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";

import { enviar } from "../../services/api.js";
export default function QrCode() {
  const q = useConsulta("/aulas");
  const [aula, setAula] = useState("");
  const [totem, setTotem] = useState("Portaria");
  const [ativo, setAtivo] = useState(false);
  const [codigo, setCodigo] = useState(null);
  const [erro, setErro] = useState("");
  const [restante, setRestante] = useState(0);
  useEffect(() => {
    if (!ativo || !aula) return undefined;
    let cancelado = false;
    let timer;
    async function gerar() {
      try {
        const r = await enviar("/qrcode", { aulaId: Number(aula), totem });
        if (cancelado) return;
        setCodigo(r);
        setErro("");
        timer = setTimeout(
          gerar,
          Math.max(500, new Date(r.expiraEm).getTime() - Date.now()),
        );
      } catch (e) {
        if (!cancelado) {
          setCodigo(null);
          setErro(e.message);
          timer = setTimeout(gerar, 5000);
        }
      }
    }
    gerar();
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [ativo, aula, totem]);
  useEffect(() => {
    if (!codigo) return undefined;
    function atualizar() {
      setRestante(
        Math.max(
          0,
          Math.ceil((new Date(codigo.expiraEm).getTime() - Date.now()) / 1000),
        ),
      );
    }
    const timer = setInterval(atualizar, 250);
    return () => clearInterval(timer);
  }, [codigo]);
  return (
    <>
      <h1>QR Code de entrada</h1>
      <p>
        Código renovado automaticamente a cada 30 segundos. Selecione a aula
        correspondente à turma/turno.
      </p>
      <Consulta consulta={q}>
        {(d) => (
          <label>
            Aula
            <select
              value={aula}
              disabled={ativo}
              onChange={(e) => {
                setCodigo(null);
                setAula(e.target.value);
              }}
            >
              <option value="">Selecione</option>
              {Array.isArray(d) &&
                d
                  .filter((a) => !a.cancelada && !a.frequenciaFechada)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      Turma {a.turmaId} · {a.inicio}–{a.fim}
                    </option>
                  ))}
            </select>
          </label>
        )}
      </Consulta>
      <label>
        Totem
        <input
          value={totem}
          maxLength={80}
          disabled={ativo}
          onChange={(e) => {
            setCodigo(null);
            setTotem(e.target.value);
          }}
        />
      </label>
      <button
        disabled={!aula || !totem.trim()}
        onClick={() => {
          setCodigo(null);
          setAtivo((v) => !v);
        }}
      >
        {ativo ? "Parar exibição" : "Iniciar exibição"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {codigo && restante > 0 && (
        <section className="cartao qr">
          <QRCodeCanvas value={codigo.token} size={240} />
          <p>
            Validade: {restante}s · Unidade {codigo.unidade}
          </p>
        </section>
      )}
    </>
  );
}
