export const dataCurta = (v) =>
  v
    ? new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
      }).format(new Date(v.length === 10 ? v + "T12:00:00" : v))
    : "—";
export const hora = (v) =>
  v
    ? new Date(v).toLocaleTimeString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
