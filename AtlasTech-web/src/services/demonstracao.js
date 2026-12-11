// Dados locais: uma sessão demonstrativa nunca consulta ou altera a API real.
export const TOKEN_DEMO = "atlas-demo:";
export function usuarioDemo(perfil) {
  return { id: 1, idUsuario: 1, nome: { Aluno: "Lucas Ferreira", Professor: "Mariana Costa", Coordenação: "Renata Almeida" }[perfil], perfil, email: `${perfil === "Aluno" ? "lucas" : perfil === "Professor" ? "mariana" : "renata"}@exemplo.test` };
}
function data(dias = 0) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}
const turmas = [
  ["DS-01", "Desenvolvimento de Sistemas", "Manhã", "07:30:00"],
  ["MEC-02", "Mecatrônica", "Tarde", "13:00:00"],
  ["ADM-03", "Administração", "Noturno", "18:30:00"],
].map(([sigla, curso, turno, horarioEntrada], i) => ({ id: i + 1, idTurma: i + 1, sigla, curso, turno, horarioEntrada, periodo: "2026/2", totalAlunos: 4, atrasosHoje: i + 1 }));
const nomes = ["Lucas Ferreira", "Ana Beatriz Lima", "Pedro Santos", "Julia Oliveira", "Gabriel Souza", "Isabela Martins", "Rafael Costa", "Laura Ribeiro", "Matheus Almeida", "Sofia Carvalho", "Bruno Rocha", "Camila Nunes"];
const alunos = nomes.map((nome, i) => ({ id: i + 1, matriculaId: i + 1, nome, turmaId: Math.floor(i / 4) + 1, turma: turmas[Math.floor(i / 4)].sigla, ocorrencias: i % 5, ultimoAtraso: data(i), totalRegistros: 40, presencas: 39 - i, status: ["Em atendimento", "Aberta", "Aguardando família", "Concluída", "Sem ocorrências"][i % 5] }));
const ordens = alunos.filter(a => a.status !== "Sem ocorrências").map((a, i) => ({ id: i + 1, alunoId: a.id, matriculaId: a.matriculaId, aluno: a.nome, turmaId: a.turmaId, turma: a.turma, status: a.status, prioridade: ["Alta", "Média", "Baixa"][i % 3], motivo: ["Atrasos recorrentes por transporte", "Acompanhamento de frequência", "Retorno de atendimento pedagógico"][i % 3], tipoOcorrencia: "Atraso", dataOcorrencia: data(i), abertaEm: `${data(i)}T08:10:00-03:00`, retornoProfessor: "Aluno orientado pela equipe. Acompanhar a frequência nas próximas aulas.", versao: 1 }));
const presencas = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, aluno: nomes[0], turma: "DS-01", tipo: "Atraso", data: data(i * 2), horarioPrevisto: "07:30:00", chegadaEm: `${data(i * 2)}T07:45:00-03:00`, justificada: i % 2 === 0, liberada: true, motivo: "Atraso no transporte público" }));
const documentos = ["Aprovado", "Em análise"].map((status, i) => ({ id: i + 1, presencaId: i + 1, nomeOriginal: `declaracao-exemplo-${i + 1}.txt`, tipoDocumento: "Declaração", status, enviadoEm: `${data(i)}T10:00:00-03:00` }));
const arquivosDemo = new Map();
export function consultarDemo(path, options, perfil) {
  const u = usuarioDemo(perfil);
  const url = new URL(path, "https://demo.local");
  const p = url.pathname;
  const params = url.searchParams;
  if (p === "/qrcode/geral" && options.method === "POST") {
    if (perfil === "Aluno") throw new Error("Entre como gestor para gerar o código demonstrativo.");
    const expira = Date.now() + 15 * 60 * 1000;
    const codigo = crypto.randomUUID();
    return { token: `SENAI-DEMO:${expira}:${codigo}`, codigo: codigo.slice(0, 8).toUpperCase(), expiraEm: new Date(expira).toISOString() };
  }
  if (p === "/chegadas" && options.method === "POST") {
    if (perfil !== "Aluno") throw new Error("Entre como aluno para registrar a chegada.");
    const { token } = JSON.parse(options.body || "{}");
    const partes = /^SENAI-DEMO:(\d{13}):([a-f0-9-]{36})$/.exec(token || "");
    if (!partes) throw new Error("No modo de demonstração, leia um QR Code gerado pelo perfil Gestor na demonstração.");
    if (Number(partes[1]) <= Date.now() || Number(partes[1]) > Date.now() + 15 * 60 * 1000)
      throw new Error("QR Code expirado ou inválido. Peça ao gestor para gerar um novo.");
    const anterior = presencas.find(p => p.tokenDemo === token);
    if (anterior) return anterior;
    const registro = { id: Math.max(...presencas.map(p => p.id)) + 1, aluno: nomes[0], turma: "DS-01", tipo: "Atraso", data: data(), horarioPrevisto: "07:30:00", chegadaEm: new Date().toISOString(), justificada: false, liberada: true, motivo: "", tokenDemo: token };
    presencas.unshift(registro);
    return registro;
  }
  if (/^\/presencas\/\d+\/motivo$/.test(p) && options.method === "PUT" && perfil === "Aluno") {
    const registro = presencas.find(r => r.id === Number(p.split("/")[2]));
    if (!registro?.tokenDemo) throw new Error("Leia o QR Code demonstrativo antes de registrar o motivo.");
    const { motivo } = JSON.parse(options.body || "{}");
    if (typeof motivo !== "string" || !motivo.trim() || motivo.length > 500) throw new Error("Informe um motivo de até 500 caracteres.");
    registro.motivo = motivo.trim();
    return registro;
  }
  if (p === "/documentos" && options.method === "POST" && perfil === "Aluno") {
    const arquivo = options.body.get("arquivo");
    const presencaId = Number(options.body.get("presencaId"));
    if (!presencas.some(p => p.id === presencaId) || !(arquivo instanceof Blob) || arquivo.size > 5 * 1024 * 1024 || !["application/pdf", "image/jpeg", "image/png"].includes(arquivo.type))
      throw new Error("Selecione uma presença e um arquivo PDF, JPG ou PNG de até 5 MB.");
    const doc = { id: Math.max(...documentos.map(d => d.id)) + 1, presencaId, nomeOriginal: arquivo.name, tipoDocumento: "Comprovante", status: "Em análise", enviadoEm: new Date().toISOString() };
    documentos.unshift(doc);
    arquivosDemo.set(doc.id, arquivo);
    return doc;
  }
  if (options.method && options.method !== "GET") throw new Error("Demonstração: alterações não são salvas. Entre com sua conta para registrar dados.");
  const minhasOrdens = perfil === "Aluno" ? ordens.filter(o => o.alunoId === 1) : ordens;
  function filtrar(items) {
    const busca = (params.get("buscar") || "").toLocaleLowerCase("pt-BR");
    return items.filter(item => (!busca || [item.nome, item.aluno, item.sigla, item.curso, item.turma].some(v => v?.toLocaleLowerCase("pt-BR").includes(busca))) && ["turmaId", "status", "turno", "periodo", "prioridade"].every(k => !params.get(k) || String(item[k]) === params.get(k)) && (!params.get("alunoId") || String(item.id) === params.get("alunoId")) && (!params.get("inicio") || (item.dataOcorrencia || item.data || data()) >= params.get("inicio")) && (!params.get("fim") || (item.dataOcorrencia || item.data || data()) <= params.get("fim")));
  }
  function pagina(items) {
    const filtrados = filtrar(items);
    const n = Number(params.get("pagina")) || 1;
    const tamanhoPagina = 50;
    return { items: filtrados.slice((n - 1) * tamanhoPagina, n * tamanhoPagina), total: filtrados.length, pagina: n, tamanhoPagina, totalPaginas: Math.ceil(filtrados.length / tamanhoPagina) };
  }
  const ranking = [...alunos].sort((a, b) => b.ocorrencias - a.ocorrencias).map(a => ({ ...a, total: a.ocorrencias }));
  if (p === "/sessao" || p === "/perfil") return { ...u, telefone: "(11) 90000-0000", dataNascimento: "2008-05-14", matricula: "20260001" };
  if (p === "/aluno/resumo") return { matricula: { id: 1, turma: "DS-01", curso: turmas[0].curso, turno: "Manhã", periodo: "2026/2", modeloEnsino: "Técnico" }, percentualPresenca: 98, totalAtrasos: presencas.length, totalAtrasosMes: presencas.filter(p => p.data.slice(0, 7) === data().slice(0, 7)).length, pontosAtivos: 4, limite: 3, ordensAbertas: 1, documentosEnviadosMes: 2, documentosEmAnalise: 1, documentosAprovados: 1, statusAtual: "Em acompanhamento" };
  if (p === "/professor/inicio" || p === "/gestao/resumo") return { totalAlunos: alunos.length, atrasosHoje: 6, emAtendimento: ordens.filter(o => o.status === "Em atendimento").length, concluidosHoje: 1, turmas, ranking: ranking.slice(0, 4), alertas: 4 };
  if (p === "/turmas") return turmas;
  if (/^\/(professor|gestao)\/turmas$/.test(p)) return pagina(turmas);
  if (/^\/(professor|gestao)\/alunos$/.test(p)) {
    const ordem = params.get("ordem");
    const lista = [...alunos].filter(a => !params.get("dias") || a.ultimoAtraso >= data(Number(params.get("dias"))));
    lista.sort((a, b) => ordem === "nome" ? a.nome.localeCompare(b.nome) : ordem === "nome-desc" ? b.nome.localeCompare(a.nome) : ordem === "melhores" ? b.presencas - a.presencas : ordem === "frequencia" ? a.presencas - b.presencas : b.ocorrencias - a.ocorrencias);
    return pagina(lista);
  }
  if (p === "/ordens-servico" || /^\/(professor\/acolhimentos|gestao\/ordens)$/.test(p)) return pagina(minhasOrdens);
  if (/^\/ordens-servico\/\d+$/.test(p)) {
    const ordem = minhasOrdens.find(o => o.id === Number(p.split("/").pop()));
    if (!ordem) throw new Error("Ocorrência demonstrativa não encontrada.");
    return { ordem, historico: [{ id: 1, criadoEm: ordem.abertaEm, statusNovo: ordem.status, retornoCompartilhado: ordem.retornoProfessor }], notas: [] };
  }
  if (p === "/presencas") return pagina(presencas);
  if (p === "/documentos") return pagina(documentos);
  if (/^\/documentos\/\d+$/.test(p)) return arquivosDemo.get(Number(p.split("/").pop())) || new Blob(["Documento fictício para demonstração. Sem validade."], { type: "text/plain" });
  if (/^\/(professor|gestao)\/relatorios$/.test(p)) {
    const selecionadas = filtrar(ordens);
    return { total: selecionadas.length, recorrentes: 4, concluidos: selecionadas.filter(o => o.status === "Concluída").length, tempoMedioHoras: 12, tempoMedioDias: 2, porTurma: turmas.map(t => ({ turma: t.sigla, total: selecionadas.filter(o => o.turmaId === t.id).length })), motivos: [...new Set(selecionadas.map(o => o.motivo))].map(motivo => ({ motivo, total: selecionadas.filter(o => o.motivo === motivo).length })), ranking };
  }
  if (p === "/modelos-ensino") return [{ id: 1, nome: "Técnico" }, { id: 2, nome: "Aprendizagem industrial" }];
  if (p === "/gestao/matriculas" || p === "/matriculas") return alunos.map(a => ({ ...a, alunoId: a.id, aluno: a.nome }));
  if (/\/professores$/.test(p)) return [{ id: 2, nome: "Mariana Costa" }];
  throw new Error("Esta funcionalidade precisa de uma conta conectada à API.");
}
