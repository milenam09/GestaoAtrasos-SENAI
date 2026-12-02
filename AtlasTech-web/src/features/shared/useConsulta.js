import { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api.js";
export function useConsulta(path, polling = false) {
  const [state, setState] = useState(null);
  const [versao, setVersao] = useState(0);
  const key = `${path}:${versao}`;
  const atualizar = useCallback(() => setVersao((v) => v + 1), []);
  useEffect(() => {
    let ativo = true;
    let executando = false;
    async function carregar() {
      if (executando) return;
      executando = true;
      try {
        const dados = await api(path);
        if (ativo) setState({ key, dados, erro: "" });
      } catch (e) {
        if (ativo) setState({ key, dados: null, erro: e.message });
      } finally {
        executando = false;
      }
    }
    carregar();
    const timer = polling
      ? setInterval(() => {
          if (!document.hidden) carregar();
        }, 5000)
      : null;
    return () => {
      ativo = false;
      if (timer) clearInterval(timer);
    };
  }, [path, polling, key]);
  return {
    dados: state?.key === key ? state.dados : null,
    erro: state?.key === key ? state.erro : "",
    carregando: state?.key !== key,
    atualizar,
  };
}
