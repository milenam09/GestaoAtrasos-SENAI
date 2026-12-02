using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
namespace AtlasTech_api.Controllers;
[ApiController, Route("api/aluno/resumo"), Authorize(Roles=Perfis.Aluno)]
public class AlunoPainelController(GestaoAtrasoContext db,AcessoService acesso,TimeProvider tempo):ControllerBase
{
 [HttpGet] public async Task<IActionResult> Obter()
 {
  var id=AcessoService.Id(User);var hoje=DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(tempo.GetUtcNow(),TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo")).DateTime);var inicio=new DateOnly(hoje.Year,hoje.Month,1);var fim=inicio.AddMonths(1);
  var presencas=acesso.Presencas(User);var mes=presencas.Where(p=>db.Aulas.Any(a=>a.Id==p.AulaId&&a.Data>=inicio&&a.Data<fim));
  var matricula=await(from m in db.Matriculas join t in db.Turmas on m.TurmaId equals t.IdTurma join modelo in db.ModelosEnsino on t.ModeloEnsinoId equals modelo.Id where m.AlunoId==id&&m.Inicio<=hoje&&(m.Fim==null||m.Fim>=hoje) orderby m.Inicio descending select new{m.Id,Turma=t.Sigla,t.Curso,t.Turno,t.Periodo,ModeloEnsino=modelo.Nome}).FirstOrDefaultAsync();
  var presencaIds=presencas.Select(p=>p.Id);var docs=db.Documentos.Where(d=>presencaIds.Contains(d.PresencaId)&&!d.Sigiloso&&d.EnviadoPorId==id);var dataMes=new DateTimeOffset(inicio.ToDateTime(TimeOnly.MinValue),TimeSpan.FromHours(-3));var fimMes=dataMes.AddMonths(1);
  var total=await presencas.CountAsync();var presentes=await presencas.CountAsync(p=>p.Tipo!="Falta");var ativos=await presencas.CountAsync(p=>!p.Justificada&&p.Tipo!="Pontual");
  return Ok(new{documentosEnviadosMes=await docs.CountAsync(d=>d.EnviadoEm>=dataMes&&d.EnviadoEm<fimMes),documentosEmAnalise=await docs.CountAsync(d=>d.Status=="Em análise"),documentosAprovados=await docs.CountAsync(d=>d.Status=="Aprovado"),matricula,totalAtrasosMes=await mes.CountAsync(p=>p.Tipo=="Atraso"),totalAtrasos=await presencas.CountAsync(p=>p.Tipo=="Atraso"),pontosAtivos=ativos,limite=3,percentualPresenca=total==0?(int?)null:(int)Math.Round(presentes*100.0/total),ordensAbertas=await acesso.Ordens(User).CountAsync(o=>o.Status!="Concluída"),statusAtual=ativos>=3?"Em acompanhamento":ativos>0?"Em alerta":"Regular"});
 }
}