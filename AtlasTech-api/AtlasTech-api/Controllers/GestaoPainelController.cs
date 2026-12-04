using System.ComponentModel.DataAnnotations;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
namespace AtlasTech_api.Controllers;

[ApiController, Route("api/gestao"), Authorize(Roles=Perfis.Gestao)]
public class GestaoPainelController(GestaoAtrasoContext db, PainelEscolarConsultas consultas, OrdemServicoService ordens, TimeProvider tempo):ControllerBase
{
    [HttpGet("turmas")]
    public async Task<IActionResult> Turmas([Range(1,100000)] int pagina=1,string? buscar=null,string? turno=null,string? periodo=null)=>Ok(await consultas.Turmas(User,pagina,buscar,turno,periodo));
    [HttpGet("alunos")]
    public async Task<IActionResult> Alunos([Range(1,100000)] int pagina=1,int? turmaId=null,string? buscar=null,string? status=null,string ordem="ocorrencias",int? alunoId=null,[Range(1,366)] int? dias=null)=>Ok(await consultas.Alunos(User,pagina,turmaId,buscar,status,ordem,alunoId,dias));
    [HttpGet("ordens")]
    public async Task<IActionResult> Ordens([Range(1,100000)] int pagina=1,string? buscar=null,int? turmaId=null,string? status=null,DateOnly? inicio=null,DateOnly? fim=null,string? prioridade=null)=>Ok(await consultas.Ordens(User,pagina,buscar,turmaId,status,inicio,fim,prioridade));
    [HttpGet("relatorios")]
    public async Task<IActionResult> Relatorios(DateOnly inicio,DateOnly fim)=>Ok(await consultas.Relatorios(User,inicio,fim));
    [HttpGet("resumo")]
    public async Task<IActionResult> Resumo()=>Ok(await consultas.Inicio(User));
    [HttpGet("inicio")]
    public async Task<IActionResult> Inicio()
    {
        var hoje=DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(tempo.GetUtcNow(),TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo")).DateTime);
        var de=new DateTimeOffset(hoje.ToDateTime(TimeOnly.MinValue),TimeSpan.FromHours(-3));var ate=de.AddDays(1);
        var os=db.OrdensServico.AsNoTracking();
        var prioridades=await(from o in os where o.Status!="Concluída" join u in db.Usuarios on o.AlunoId equals u.IdUsuario join m in db.Matriculas on o.MatriculaId equals m.Id join t in db.Turmas on m.TurmaId equals t.IdTurma orderby o.Prioridade=="Alta"?0:o.Prioridade=="Média"?1:2,o.AbertaEm select new{o.Id,u.Nome,Turma=t.Sigla,t.Curso,o.Prioridade,o.Motivo,o.AbertaEm}).Take(3).ToListAsync();
        var notificacoes=await(from h in db.HistoricoTratativas join o in os on h.OrdemServicoId equals o.Id join u in db.Usuarios on o.AlunoId equals u.IdUsuario orderby h.CriadoEm descending select new{h.Id,h.OrdemServicoId,u.Nome,h.StatusNovo,h.CriadoEm}).Take(4).ToListAsync();
        return Ok(new{totalCasos=await os.CountAsync(o=>o.Status!="Concluída"),emAndamento=await os.CountAsync(o=>o.Status=="Em atendimento"),aguardandoRetorno=await os.CountAsync(o=>o.Status=="Aguardando família"),concluidosHoje=await os.CountAsync(o=>o.ConcluidaEm>=de&&o.ConcluidaEm<ate),alertas=await db.Presencas.Where(p=>!p.Justificada&&p.Tipo!="Pontual").GroupBy(p=>p.MatriculaId).CountAsync(g=>g.Count()>=3),prioridades,notificacoes});
    }
    [HttpGet("matriculas")]
    public async Task<IActionResult> Matriculas(string? buscar=null)
    {
        var hoje=DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(tempo.GetUtcNow(),TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo")).DateTime);
        var q=from m in db.Matriculas where m.Inicio<=hoje&&(m.Fim==null||m.Fim>=hoje) join u in db.Usuarios on m.AlunoId equals u.IdUsuario join t in db.Turmas on m.TurmaId equals t.IdTurma select new{m.Id,m.AlunoId,m.TurmaId,Aluno=u.Nome,Turma=t.Sigla,t.Curso,Cpf=u.Cpf};
        if(!string.IsNullOrWhiteSpace(buscar))q=q.Where(m=>m.Aluno.Contains(buscar)||(m.Turma??"").Contains(buscar)||(m.Cpf??"").Contains(buscar));
        return Ok(await q.OrderBy(m=>m.Aluno).Select(m=>new{m.Id,m.AlunoId,m.TurmaId,m.Aluno,m.Turma,m.Curso}).Take(50).ToListAsync());
    }
    [HttpGet("turmas/{id:int}/professores")]
    public async Task<IActionResult> Professores(int id)=>Ok(await(from p in db.ProfessoresTurmas where p.TurmaId==id join u in db.Usuarios on p.ProfessorId equals u.IdUsuario select new{Id=u.IdUsuario,u.Nome}).ToListAsync());
    [HttpPost("ordens")]
    public async Task<IActionResult> CriarOrdem(NovaOrdemGestao r)
    {
        if(r.DataOcorrencia==default)return BadRequest(new{mensagem="Informe a data da ocorrência."});
        return Ok(await ordens.Abrir(User,r.MatriculaId,r.Motivo,new(r.Prioridade,r.TipoOcorrencia,r.DataOcorrencia,r.Observacoes,r.ProfessorResponsavelId)));
    }
    [HttpPost("turmas")]
    public async Task<IActionResult> CriarTurma(NovaTurmaGestao r)
    {
        if(r.Inicio==default||r.Fim<r.Inicio||r.Fim.DayNumber-r.Inicio.DayNumber>366||r.Horarios.Length==0||r.Horarios.Length>14||r.Horarios.Any(h=>h.Dia<0||h.Dia>6||h.Fim<=h.Inicio))
            return BadRequest(new{mensagem="Informe um período de até 366 dias e ao menos um horário válido."});
        var horarios=r.Horarios.Distinct().ToArray();
        if(horarios.Any(a=>horarios.Any(b=>a!=b&&a.Dia==b.Dia&&a.Inicio<b.Fim&&b.Inicio<a.Fim)))
            return BadRequest(new{mensagem="Os horários de aula não podem se sobrepor."});
        if(!await db.ModelosEnsino.AnyAsync(m=>m.Id==r.ModeloEnsinoId))return BadRequest(new{mensagem="Selecione um modelo de ensino cadastrado."});
        var aulas=new List<Aula>();
        for(var data=r.Inicio;data<=r.Fim;data=data.AddDays(1))
            foreach(var h in horarios.Where(h=>h.Dia==(int)data.DayOfWeek))aulas.Add(new Aula{Data=data,Inicio=h.Inicio,Fim=h.Fim});
        if(aulas.Count==0)return BadRequest(new{mensagem="O período não contém os dias de aula selecionados."});
        await using var tx=await db.Database.BeginTransactionAsync();
        var turma=new Turma{Curso=r.Curso.Trim(),Sigla=r.Sigla.Trim(),Periodo=r.Periodo.Trim(),Turno=r.Turno,ModeloEnsinoId=r.ModeloEnsinoId,HorarioEntrada=horarios.Min(h=>h.Inicio),LimiteAtrasosConsecutivos=3,Sala=r.Sala,Capacidade=r.Capacidade};
        db.Turmas.Add(turma);await db.SaveChangesAsync();
        foreach(var aula in aulas)aula.TurmaId=turma.IdTurma;
        db.Aulas.AddRange(aulas);await db.SaveChangesAsync();await tx.CommitAsync();
        return Ok(new{id=turma.IdTurma,totalAulas=aulas.Count});
    }
}
public record HorarioGestao(int Dia,TimeOnly Inicio,TimeOnly Fim);
public record NovaTurmaGestao([Required,MaxLength(100)]string Curso,[Required,MaxLength(20)]string Sigla,[Required,MaxLength(30)]string Periodo,[Required,MaxLength(20)]string Turno,int ModeloEnsinoId,[MaxLength(80)]string? Sala,[Range(1,200)]int? Capacidade,DateOnly Inicio,DateOnly Fim,[Required]HorarioGestao[] Horarios);
public record NovaOrdemGestao([Range(1,int.MaxValue)]int MatriculaId,[Required,MaxLength(500)]string Motivo,[Required,MaxLength(80)]string TipoOcorrencia,DateOnly DataOcorrencia,[Required,RegularExpression("^(Alta|Média|Baixa)$")]string Prioridade,[MaxLength(500)]string? Observacoes,int? ProfessorResponsavelId);
