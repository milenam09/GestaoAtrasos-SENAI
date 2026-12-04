import { useCallback, useState } from "react";
import { FluxoAtrasoContext } from "./useFluxoAtraso.js";

export default function FluxoAtrasoProvider({ children }) {
  const [presenca, setPresenca] = useState(null);
  const limpar = useCallback(() => setPresenca(null), []);
  const iniciar = useCallback((registro) => {
    if (!Number.isInteger(registro?.id) || registro.id <= 0)
      throw new Error("A leitura não retornou um registro válido. Leia o QR Code novamente.");
    setPresenca(registro);
  }, []);
  return (
    <FluxoAtrasoContext.Provider value={{ presenca, iniciar, limpar }}>
      {children}
    </FluxoAtrasoContext.Provider>
  );
}
