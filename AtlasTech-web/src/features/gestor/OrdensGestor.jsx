import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela } from "../shared/UI.jsx";
import { ModalAluno } from "../aluno/Visual.jsx";
import { Header, Busca, Badge, Paginacao, Ver } from "../professor/UI.jsx";
import { Detalhe } from "../atendimentos/Ordens.jsx";
export default function OrdensGestor() {
  const { usuario } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const [params, setParams] = useSearchParams();
  const [pagina, setPagina] = useState(1),
    [buscar, setBuscar] = useState(""),
    [turmaId, setTurma] = useState(""),
    [status, setStatus] = useState(""),
    [prioridade, setPrioridade] = useState(""),
    [inicio, setInicio] = useState(""),
    [fim, setFim] = useState(""),
    [filtros, setFiltros] = useState(false);
  const turmas = useConsulta("/turmas");
  const query = new URLSearchParams({
    pagina,
    buscar,
    turmaId,
    status,
    prioridade,
  });
  if (inicio) query.set("inicio", inicio);
  if (fim) query.set("fim", fim);
  const q = useConsulta("/gestao/ordens?" + query, true);
  const selecionada = Number(params.get("os")) || null;
  function filtro(set, v) {
    set(v);
    setPagina(1);
  }
  function abrir(id) {
    setParams(id ? { os: id } : {});
  }
  return (
    <>
      <Header
        titulo="Ordens de serviço"
        subtitulo="Acompanhe e gerencie as ocorrências dos alunos."
      />
      <div className="gestor-toolbar">
        <Link className="gestor-botao" to={base + "/ocorrencias/nova"}>
          ＋ Nova OS
        </Link>
      </div>
      <div className="professor-filtros">
        <Busca
          valor={buscar}
          mudar={(v) => filtro(setBuscar, v)}
          placeholder="Buscar por aluno ou turma..."
        />
        <select
          aria-label="Filtrar turma"
          value={turmaId}
          onChange={(e) => filtro(setTurma, e.target.value)}
        >
          <option value="">Todas as turmas</option>
          {(turmas.dados || []).map((t) => (
            <option key={t.idTurma} value={t.idTurma}>
              {t.sigla}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar status"
          value={status}
          onChange={(e) => filtro(setStatus, e.target.value)}
        >
          <option value="">Todos os status</option>
          {["Aberta", "Em atendimento", "Aguardando família", "Concluída"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
        <button aria-expanded={filtros} onClick={() => setFiltros(!filtros)}>
          ☷ Filtros
        </button>
      </div>
      {filtros && (
        <div className="gestor-filtros-extras">
          <label>
            Desde
            <input
              type="date"
              value={inicio}
              onChange={(e) => filtro(setInicio, e.target.value)}
            />
          </label>
          <label>
            Até
            <input
              type="date"
              min={inicio}
              value={fim}
              onChange={(e) => filtro(setFim, e.target.value)}
            />
          </label>
          <label>
            Prioridade
            <select
              value={prioridade}
              onChange={(e) => filtro(setPrioridade, e.target.value)}
            >
              <option value="">Todas</option>
              {["Alta", "Média", "Baixa"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      <Consulta consulta={q}>
        {(d) => (
          <>
            <Tabela
              colunas={[
                "Nº OS",
                "Aluno",
                "Turma",
                "Motivo",
                "Prioridade",
                "Status",
                "Ações",
              ]}
              itens={d.items}
              linha={(o) => (
                <tr key={o.id}>
                  <td>OS-{String(o.id).padStart(5, "0")}</td>
                  <td>{o.aluno}</td>
                  <td>{o.turma}</td>
                  <td>{o.tipoOcorrencia || o.motivo}</td>
                  <td>
                    <Badge valor={o.prioridade || "Não definida"} />
                  </td>
                  <td>
                    <Badge valor={o.status} />
                  </td>
                  <td>
                    <div className="professor-acoes-celula">
                      <Ver executar={() => abrir(o.id)} />
                      <button
                        className="gestor-mais"
                        aria-label={"Mais opções da OS " + o.id}
                        onClick={() => abrir(o.id)}
                      >
                        ⋮
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            />
            <Paginacao dados={d} mudar={setPagina} />
          </>
        )}
      </Consulta>
      {selecionada && (
        <ModalAluno
          titulo={"Ordem de serviço " + selecionada}
          fechar={() => abrir(null)}
        >
          <button autoFocus onClick={() => abrir(null)}>
            Fechar ×
          </button>
          <Detalhe id={selecionada} atualizar={q.atualizar} />
        </ModalAluno>
      )}
    </>
  );
}
