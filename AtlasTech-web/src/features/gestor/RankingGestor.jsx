import "../shared/listas-portal.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, inicioPerfil } from "../auth/useAuth.js";
import { useConsulta } from "../shared/useConsulta.js";
import { Consulta, Tabela } from "../shared/UI.jsx";
import { Header, Avatar, Paginacao } from "../professor/UI.jsx";

export default function RankingGestor({ endpoint = "/gestao/alunos" }) {
  const { usuario } = useAuth();
  const base = inicioPerfil(usuario.perfil);
  const [filtros, setFiltros] = useState({ turmaId: "", ordem: "melhores", dias: "30" });
  const [aplicados, setAplicados] = useState(filtros);
  const [pagina, setPagina] = useState(1);
  const turmas = useConsulta("/turmas");
  const q = useConsulta(endpoint + "?" + new URLSearchParams({ ...aplicados, pagina }), true);
  function campo(nome, valor) { setFiltros({ ...filtros, [nome]: valor }); }
  return <div className="portal-listas">
    <Header titulo="Alunos" subtitulo="Acompanhe o engajamento e a frequência dos alunos." />
    <form className="gestor-ranking-filtros" onSubmit={(e) => { e.preventDefault(); setAplicados(filtros); setPagina(1); }}>
      <label>Turma<select value={filtros.turmaId} onChange={(e) => campo("turmaId", e.target.value)}>
        <option value="">Todas as turmas</option>
        {(turmas.dados || []).map((t) => <option key={t.idTurma} value={t.idTurma}>{t.sigla}</option>)}
      </select></label>
      <label>Ordenar por<select value={filtros.ordem} onChange={(e) => campo("ordem", e.target.value)}>
        <option value="melhores">Melhores alunos · frequência</option><option value="frequencia">Menor frequência</option>
        <option value="nome">Nome (A–Z)</option><option value="nome-desc">Nome (Z–A)</option>
      </select></label>
      <label>Período<select value={filtros.dias} onChange={(e) => campo("dias", e.target.value)}>
        <option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="">Todo o histórico</option>
      </select></label>
      <button type="submit">Aplicar filtros</button>
    </form>
    <Consulta consulta={q}>{(d) => <>
      <Tabela colunas={["Posição", "Aluno", "Turma", "Frequência", "Atividades", "Engajamento", "Status", "Ações"]} itens={d.items} linha={(a, i) => {
        const frequencia = a.totalRegistros ? Math.round(a.presencas * 100 / a.totalRegistros) : null;
        const status = frequencia === null ? "Sem registros" : frequencia >= 95 ? "Excelente" : frequencia >= 85 ? "Bom" : frequencia >= 75 ? "Atenção" : "Risco";
        return <tr key={a.matriculaId}>
          <td><span className={"gestor-posicao " + (frequencia === null ? "neutra" : frequencia >= 85 ? "boa" : "risco")}>{(d.pagina - 1) * d.tamanhoPagina + i + 1}</span></td>
          <td><span className="professor-aluno-nome"><Avatar nome={a.nome} />{a.nome}</span></td><td>{a.turma}</td>
          <td>{frequencia === null ? "—" : frequencia + "%"}</td>
          <td title="Sem avaliações registradas">—</td><td title="Sem avaliações registradas">—</td>
          <td><span className={"professor-badge " + (frequencia === null ? "cinza" : frequencia >= 95 ? "verde" : frequencia >= 85 ? "azul" : "vermelho")}>{status}</span></td>
          <td><Link className="gestor-detalhes-link" aria-label={"Ver detalhes de " + a.nome} to={base + "/alunos?alunoId=" + a.id}>⋮</Link></td>
        </tr>;
      }} />
      <Paginacao dados={d} mudar={setPagina} />
    </>}</Consulta>
    <p className="gestor-nota-ranking">Status calculado pela frequência no período. Atividades e engajamento aguardam avaliações registradas.</p>
    <Link className="gestor-botao-outline" to={base + "/alunos"}>Voltar à lista</Link>
  </div>;
}
