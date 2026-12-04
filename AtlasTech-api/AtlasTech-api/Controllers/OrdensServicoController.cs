using AtlasTech_api.Dtos;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Controllers;
[ApiController, Route("api")]
public class OrdensServicoController(GestaoAtrasoContext db, AcessoService acesso, OrdemServicoService ordens, AtendimentoService atendimento, TimeProvider tempo) : ControllerBase
{
    [HttpGet("ordens-servico")]
    public async Task<IActionResult> ListarOrdens([FromQuery, Range(1, 100000)] int pagina = 1, string? status = null)
    {
        var q = acesso.Ordens(User).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(status))
        {
            if (status is not ("Aberta" or "Em atendimento" or "Aguardando família" or "Concluída"))
                return BadRequest(new { mensagem = "Status de ordem de serviço inválido." });
            q = q.Where(o => o.Status == status);
        }
        return Ok(new { total = await q.CountAsync(), items = await (
            from o in q
            join u in db.Usuarios on o.AlunoId equals u.IdUsuario
            orderby o.Id descending
            select new { o.Id, o.MatriculaId, o.AlunoId, Aluno = u.Nome, o.Status, o.Motivo, o.AbertaEm, o.ConcluidaEm, o.RetornoProfessor, o.CienciaProfessorEm, o.Versao }).Skip((pagina - 1) * 50).Take(50).ToListAsync() });
    }

    [HttpPost("ordens-servico"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> Abrir(OrdemRequest r) => Ok(await ordens.Abrir(User, r.MatriculaId, r.Motivo));
    [HttpGet("ordens-servico/{id:int}")]
    public async Task<IActionResult> Ordem(int id)
    {
        var o = await acesso.ExigirOrdem(User, id);
        var historico = await db.HistoricoTratativas.AsNoTracking().Where(h => h.OrdemServicoId == id).OrderBy(h => h.Id).ToListAsync();
        var notas = AcessoService.Sigilo(User) ? await db.NotasSigilosas.Where(n => historico.Select(h => h.Id).Contains(n.HistoricoTratativaId)).AsNoTracking().ToListAsync() : [];
        return Ok(new { ordem = o, historico, notas, presencas = await acesso.Presencas(User).Where(p => p.OrdemServicoId == id).Select(p => new { p.Id, p.Tipo, p.Justificada }).ToListAsync() });
    }

    [HttpPost("ordens-servico/{id:int}/atendimentos"), Authorize(Roles = "AQV,Coordenação")]
    public async Task<IActionResult> Atender(int id, AtendimentoRequest r)
    {
        await atendimento.Atender(User, id, r.Status, r.RetornoProfessor, r.NotaSigilosa, r.Versao);
        return NoContent();
    }

    [HttpPost("ordens-servico/{id:int}/ciencia"), Authorize(Roles = Perfis.Professor)]
    public async Task<IActionResult> Ciencia(int id)
    {
        var o = await acesso.ExigirOrdem(User, id);
        if (o.Status != "Concluída")
            return Conflict();
        o.CienciaProfessorEm = tempo.GetUtcNow();
        o.CienciaProfessorId = AcessoService.Id(User);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
