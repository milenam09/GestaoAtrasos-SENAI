import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { enviar } from "../../services/api.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta } from "../shared/UI.jsx";
import { dataHora } from "../shared/datas.js";
export default function Chegada() {
  const [camera, setCamera] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);
  const [motivo, setMotivo] = useState("");
  const motivoRef = useRef("");
  const q = useConsulta("/presencas?pagina=1", true);
  const atualizar = q.atualizar;
  useEffect(() => {
    if (!camera) return undefined;
    let ativo = true;
    let processado = false;
    const scanner = new Html5Qrcode("leitor-real");
    let iniciou = false;
    const start = scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (token) => {
          if (!ativo || processado) return;
          processado = true;
          try {
            const r = await enviar("/chegadas", {
              token,
              motivo: motivoRef.current,
            });
            if (ativo) {
              setResultado(r);
              setCamera(false);
              atualizar();
            }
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
      .catch((e) => {
        if (ativo) {
          setErro(
            `Não foi possível acessar a câmera: ${e.message || "verifique a permissão."}`,
          );
          setCamera(false);
        }
      });
    return () => {
      ativo = false;
      start.finally(async () => {
        if (iniciou)
          try {
            await scanner.stop();
          } catch {
            /* Câmera já parada. */
          }
        try {
          scanner.clear();
        } catch {
          /* Elemento desmontado. */
        }
      });
    };
  }, [camera, atualizar]);
  return (
    <>
      <h1>Registrar chegada</h1>
      <p>
        Leia o QR Code atualizado da portaria. A validade e o horário são
        conferidos pelo servidor.
      </p>
      <section className="cartao">
        <label>
          Motivo do atraso
          <textarea
            maxLength={500}
            value={motivo}
            onChange={(e) => {
              setMotivo(e.target.value);
              motivoRef.current = e.target.value;
            }}
          />
        </label>
        <button
          onClick={() => {
            setErro("");
            setCamera((v) => !v);
          }}
        >
          {camera ? "Fechar câmera" : "Abrir câmera"}
        </button>
        {camera && <div id="leitor-real" />}
        {erro && <p role="alert">{erro}</p>}
        {resultado && (
          <p role="status">
            Chegada registrada: {resultado.tipo}. Liberação:{" "}
            {resultado.liberacao}.
          </p>
        )}
      </section>
      <h2>Último registro</h2>
      <Consulta consulta={q}>
        {(d) => {
          const p = d?.items?.[0];
          return p ? (
            <p>
              {dataHora(p.chegadaEm)} · {p.tipo} ·{" "}
              <strong>{p.liberacao}</strong>
            </p>
          ) : (
            <p>Você ainda não tem registros.</p>
          );
        }}
      </Consulta>
    </>
  );
}
