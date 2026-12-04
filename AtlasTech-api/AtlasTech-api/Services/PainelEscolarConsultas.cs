using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using Microsoft.EntityFrameworkCore;
namespace AtlasTech_api.Services;
public class PainelEscolarConsultas(GestaoAtrasoContext db,AcessoService acesso,TimeProvider tempo)
{
 private DateOnly Hoje=>DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(tempo.GetUtcNow(),TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo")).DateTime);
 private IQueryable<Turma> MinhasTurmas(System.Security.Claims.ClaimsPrincipal usuario){var id=AcessoService.Id(usuario);return db.Turmas.Where(t=>AcessoService.Gestao(usuario)||db.ProfessoresTurmas.Any(p=>p.TurmaId==t.IdTurma&&p.ProfessorId==id));}
 private IQueryable<Presenca> Registros(System.Security.Claims.ClaimsPrincipal usuario)=>acesso.Presencas(usuario);
public async Task<object> Turmas(System.Security.Claims.ClaimsPrincipal usuario,int pagina=1,string? buscar=null,string? turno=null,string? periodo=null)
 {
  var hoje=Hoje;var q=MinhasTurmas(usuario).AsNoTracking();if(!string.IsNullOrWhiteSpace(buscar))q=q.Where(t=>(t.Sigla??"").Contains(buscar)||t.Curso.Contains(buscar));if(!string.IsNullOrWhiteSpace(turno))q=q.Where(t=>t.Turno==turno);
  if(!string.IsNullOrWhiteSpace(periodo))q=q.Where(t=>t.Periodo==periodo);var total=await q.CountAsync();var items=await q.OrderBy(t=>t.Sigla).Skip((pagina-1)*6).Take(6).Select(t=>new{Id=t.IdTurma,t.Sigla,t.Curso,t.Turno,t.Periodo,t.HorarioEntrada,t.Sala,t.Capacidade,ModeloEnsino=db.ModelosEnsino.Where(m=>m.Id==t.ModeloEnsinoId).Select(m=>m.Nome).FirstOrDefault(),TotalAlunos=db.Matriculas.Count(m=>m.TurmaId==t.IdTurma&&m.Inicio<=hoje&&(m.Fim==null||m.Fim>=hoje)),AtrasosHoje=db.Presencas.Count(p=>p.Tipo=="Atraso"&&db.Aulas.Any(a=>a.Id==p.AulaId&&a.TurmaId==t.IdTurma&&a.Data==hoje))}).ToListAsync();
  return new{items,total,pagina,tamanhoPagina=6};
 }
public async Task<object> Alunos(System.Security.Claims.ClaimsPrincipal usuario,int pagina=1,int? turmaId=null,string? buscar=null,string? status=null,string ordem="ocorrencias",int? alunoId=null,int? dias=null)
 {
  var tamanho=AcessoService.Gestao(usuario)?5:10;var hoje=Hoje;var mats=acesso.Matriculas(usuario).Where(m=>m.Inicio<=hoje&&(m.Fim==null||m.Fim>=hoje));if(turmaId.HasValue)mats=mats.Where(m=>m.TurmaId==turmaId);if(alunoId.HasValue)mats=mats.Where(m=>m.AlunoId==alunoId);
  var desde=dias.HasValue?hoje.AddDays(1-dias.Value):DateOnly.MinValue;
  var registros=db.Presencas.Where(p=>db.Aulas.Any(a=>a.Id==p.AulaId&&a.Data>=desde&&(!dias.HasValue||a.Data<=hoje)));
  var q=from m in mats join u in db.Usuarios on m.AlunoId equals u.IdUsuario join t in db.Turmas on m.TurmaId equals t.IdTurma select new{Id=u.IdUsuario,MatriculaId=m.Id,u.Nome,TurmaId=t.IdTurma,Turma=t.Sigla,Ocorrencias=registros.Count(p=>p.MatriculaId==m.Id&&!p.Justificada&&p.Tipo!="Pontual"),UltimoAtraso=(from p in registros join a in db.Aulas on p.AulaId equals a.Id where p.MatriculaId==m.Id&&p.Tipo=="Atraso" select (DateOnly?)a.Data).Max(),TotalRegistros=registros.Count(p=>p.MatriculaId==m.Id),Presencas=registros.Count(p=>p.MatriculaId==m.Id&&p.Tipo!="Falta"),Status=db.OrdensServico.Where(o=>o.MatriculaId==m.Id).OrderByDescending(o=>o.Id).Select(o=>o.Status).FirstOrDefault()??"Sem ocorrências"};
  if(!string.IsNullOrWhiteSpace(buscar))q=q.Where(a=>a.Nome.Contains(buscar));if(!string.IsNullOrWhiteSpace(status))q=q.Where(a=>a.Status==status);
  var total=await q.CountAsync();q=ordem=="nome"?q.OrderBy(a=>a.Nome).ThenBy(a=>a.MatriculaId):ordem=="nome-desc"?q.OrderByDescending(a=>a.Nome).ThenBy(a=>a.MatriculaId):ordem=="melhores"?q.OrderByDescending(a=>a.TotalRegistros>0).ThenByDescending(a=>a.TotalRegistros==0?0:(double)a.Presencas/a.TotalRegistros).ThenBy(a=>a.Nome).ThenBy(a=>a.MatriculaId):ordem=="frequencia"?q.OrderByDescending(a=>a.TotalRegistros>0).ThenBy(a=>a.TotalRegistros==0?0:(double)a.Presencas/a.TotalRegistros).ThenBy(a=>a.Nome).ThenBy(a=>a.MatriculaId):q.OrderByDescending(a=>a.Ocorrencias).ThenBy(a=>a.Nome);
  var items=await q.Skip((pagina-1)*tamanho).Take(tamanho).ToListAsync();return new{items,total,pagina,tamanhoPagina=tamanho};
 }
public async Task<object> Ordens(System.Security.Claims.ClaimsPrincipal usuario,int pagina=1,string? buscar=null,int? turmaId=null,string? status=null,DateOnly? inicio=null,DateOnly? fim=null,string? prioridade=null)
 {
  var q=from o in acesso.Ordens(usuario).AsNoTracking() join m in db.Matriculas on o.MatriculaId equals m.Id join u in db.Usuarios on o.AlunoId equals u.IdUsuario join t in db.Turmas on m.TurmaId equals t.IdTurma select new{o.Id,o.MatriculaId,Aluno=u.Nome,TurmaId=t.IdTurma,Turma=t.Sigla,o.Motivo,o.Prioridade,o.TipoOcorrencia,o.DataOcorrencia,o.Status,o.AbertaEm,o.RetornoProfessor,o.CienciaProfessorEm};
  if(!string.IsNullOrWhiteSpace(buscar))q=q.Where(o=>o.Aluno.Contains(buscar)||(o.Turma??"").Contains(buscar)||o.Motivo.Contains(buscar));if(turmaId.HasValue)q=q.Where(o=>o.TurmaId==turmaId);if(!string.IsNullOrWhiteSpace(status))q=q.Where(o=>o.Status==status);
  if(inicio>fim)throw new RegraException(400,"Período inválido."); if(inicio.HasValue){var de=new DateTimeOffset(inicio.Value.ToDateTime(TimeOnly.MinValue),TimeSpan.FromHours(-3));q=q.Where(o=>o.AbertaEm>=de);} if(fim.HasValue){var ate=new DateTimeOffset(fim.Value.AddDays(1).ToDateTime(TimeOnly.MinValue),TimeSpan.FromHours(-3));q=q.Where(o=>o.AbertaEm<ate);} if(!string.IsNullOrEmpty(prioridade))q=q.Where(o=>o.Prioridade==prioridade);
  return new{total=await q.CountAsync(),items=await q.OrderByDescending(o=>o.Id).Skip((pagina-1)*5).Take(5).ToListAsync(),pagina,tamanhoPagina=5};
 }
public async Task<object> Inicio(System.Security.Claims.ClaimsPrincipal usuario)
 {
  var hoje=Hoje;var mat=acesso.Matriculas(usuario);var ids=mat.Select(m=>m.Id);var reg=Registros(usuario);var os=acesso.Ordens(usuario);
  var alunos=await mat.Where(m=>m.Inicio<=hoje&&(m.Fim==null||m.Fim>=hoje)).Select(m=>m.AlunoId).Distinct().CountAsync();
  var inicio=new DateTimeOffset(hoje.ToDateTime(TimeOnly.MinValue),TimeSpan.FromHours(-3));var fim=inicio.AddDays(1);
  var ranking=await(from p in reg where !p.Justificada&&p.Tipo!="Pontual" join m in db.Matriculas on p.MatriculaId equals m.Id join a in db.Usuarios on m.AlunoId equals a.IdUsuario join t in db.Turmas on m.TurmaId equals t.IdTurma group p by new{a.IdUsuario,a.Nome,t.Sigla} into g orderby g.Count() descending select new{Id=g.Key.IdUsuario,g.Key.Nome,Turma=g.Key.Sigla,Total=g.Count()}).Take(5).ToListAsync();
  var alertas=await reg.Where(p=>!p.Justificada&&p.Tipo!="Pontual").GroupBy(p=>p.MatriculaId).CountAsync(g=>g.Count()>=3);
  var turmas=await MinhasTurmas(usuario).OrderBy(t=>t.Sigla).Take(3).Select(t=>new{Id=t.IdTurma,t.Sigla,t.Curso,t.HorarioEntrada,TotalAlunos=db.Matriculas.Count(m=>m.TurmaId==t.IdTurma&&m.Inicio<=hoje&&(m.Fim==null||m.Fim>=hoje)),AtrasosHoje=db.Presencas.Count(p=>p.Tipo=="Atraso"&&db.Aulas.Any(a=>a.Id==p.AulaId&&a.TurmaId==t.IdTurma&&a.Data==hoje))}).ToListAsync();
  return new{totalAlunos=alunos,atrasosHoje=await reg.CountAsync(p=>p.Tipo=="Atraso"&&db.Aulas.Any(a=>a.Id==p.AulaId&&a.Data==hoje)),emAtendimento=await os.CountAsync(o=>o.Status=="Em atendimento"||o.Status=="Aguardando família"),concluidosHoje=await os.CountAsync(o=>o.ConcluidaEm>=inicio&&o.ConcluidaEm<fim),turmas,ranking,alertas};
 }
public async Task<object> Relatorios(System.Security.Claims.ClaimsPrincipal usuario,DateOnly inicio,DateOnly fim)
 {
  if(inicio==default||fim==default||inicio>fim||fim.DayNumber-inicio.DayNumber>366)throw new RegraException(400,"Informe um período válido de até 366 dias.");
  var reg=Registros(usuario).Where(p=>db.Aulas.Any(a=>a.Id==p.AulaId&&a.Data>=inicio&&a.Data<=fim));var de=new DateTimeOffset(inicio.ToDateTime(TimeOnly.MinValue),TimeSpan.FromHours(-3));var ate=new DateTimeOffset(fim.AddDays(1).ToDateTime(TimeOnly.MinValue),TimeSpan.FromHours(-3));var os=acesso.Ordens(usuario).Where(o=>o.AbertaEm>=de&&o.AbertaEm<ate);
  var media=await os.Where(o=>o.ConcluidaEm!=null).Select(o=>(double?)EF.Functions.DateDiffMinute(o.AbertaEm,o.ConcluidaEm)).AverageAsync();
  var turma=await(from p in reg where p.Tipo!="Pontual" join m in db.Matriculas on p.MatriculaId equals m.Id join t in db.Turmas on m.TurmaId equals t.IdTurma group p by t.Sigla into g select new{Turma=g.Key,Total=g.Count()}).OrderByDescending(t=>t.Total).ToListAsync();
  var motivos=await reg.Where(p=>p.Tipo!="Pontual").GroupBy(p=>p.Tipo=="Falta"?"Falta":p.Motivo==""?"Não informado":p.Motivo).Select(g=>new{Motivo=g.Key,Total=g.Count()}).OrderByDescending(m=>m.Total).Take(5).ToListAsync();
  var ranking=await(from p in reg where p.Tipo!="Pontual" join m in db.Matriculas on p.MatriculaId equals m.Id join u in db.Usuarios on m.AlunoId equals u.IdUsuario join t in db.Turmas on m.TurmaId equals t.IdTurma group p by new{u.IdUsuario,u.Nome,t.Sigla} into g orderby g.Count() descending select new{Id=g.Key.IdUsuario,g.Key.Nome,Turma=g.Key.Sigla,Total=g.Count()}).Take(5).ToListAsync();
  return new{ranking,total=await reg.CountAsync(p=>p.Tipo!="Pontual"),recorrentes=await reg.Where(p=>p.Tipo!="Pontual"&&!p.Justificada).GroupBy(p=>p.MatriculaId).CountAsync(g=>g.Count()>=3),concluidos=await os.CountAsync(o=>o.Status=="Concluída"),tempoMedioHoras=media==null?(double?)null:Math.Round(media.Value/60,1),tempoMedioDias=media==null?(double?)null:Math.Round(media.Value/1440,1),porTurma=turma,motivos};
 }
}

