import { createContext, useContext } from "react";

export const FluxoAtrasoContext = createContext(null);

export function useFluxoAtraso() {
  return useContext(FluxoAtrasoContext);
}
