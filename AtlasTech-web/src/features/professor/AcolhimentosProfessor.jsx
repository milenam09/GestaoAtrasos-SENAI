import ListaAcolhimentos from "../shared/ListaAcolhimentos.jsx";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Acao } from "../shared/UI.jsx";
import { ModalAluno } from "../aluno/Visual.jsx";
import { Badge } from "./UI.jsx";
import { enviar } from "../../services/api.js";
function DetalheOS({ id, fechar, atualizar }) {
  const q = useConsulta(`/ordens-servico/${id}`, true);
  return (
    <ModalAluno titulo="Detalhes do acolhimento" fechar={fechar}>
      <button autoFocus onClick={fechar}>
        Fechar ×
      </button>
      <Consulta consulta={q}>
        {(d) => (
          <>
            <h2>OS-{String(id).padStart(5, "0")}</h2>
            <Badge valor={d?.ordem?.status} />
            <p>{d?.ordem?.motivo}</p>
            <h3>Retorno da AQV</h3>
            <p>
              {d?.ordem?.retornoProfessor ||
                "Aguardando retorno formal da equipe."}
            </p>
            {Array.isArray(d?.historico) &&
              d.historico.map((h) => (
                <article key={h.id}>
                  <p>{h.retornoCompartilhado}</p>
                </article>
              ))}
            {d?.ordem?.status === "Concluída" &&
              !d.ordem.cienciaProfessorEm && (
                <Acao
                  executar={() => enviar(`/ordens-servico/${id}/ciencia`, {})}
                  concluido={() => {
                    q.atualizar();
                    atualizar();
                  }}
                >
                  Confirmar ciência do parecer
                </Acao>
              )}
            {d?.ordem?.cienciaProfessorEm && (
              <p>
                Ciência registrada em{" "}
                {new Date(d.ordem.cienciaProfessorEm).toLocaleString("pt-BR")}.
              </p>
            )}
          </>
        )}
      </Consulta>
    </ModalAluno>
  );
}
export default function AcolhimentosProfessor() {
  return <ListaAcolhimentos DetalheProfessor={DetalheOS} />;
}
