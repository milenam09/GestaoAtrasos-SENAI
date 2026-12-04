export function consultaInicio(q, mensagem) {
  return { ...q, erro: q.erro || (!q.carregando && (!q.dados || typeof q.dados !== "object" || Array.isArray(q.dados)) ? mensagem : "") };
}
