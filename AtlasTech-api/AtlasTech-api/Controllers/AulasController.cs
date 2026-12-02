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
public class AulasController(GestaoAtrasoContext db, AcessoService acesso, ChegadaService chegada, TimeProvider tempo) : ControllerBase
{
    [HttpGet("aulas")]
    public async Task<IActionResult> Aulas([FromQuery] DateOnly? data)
    {
        var ids = acesso.Matriculas(User).Select(m => m.TurmaId);
        var id = AcessoService.Id(User);
        var dia = data ?? DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(tempo.GetUtcNow(), TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo")).DateTime);
        return Ok(await db.Aulas.AsNoTracking().Where(a => a.Data == dia && (AcessoService.Gestao(User) || (User.IsInRole(Perfis.Professor) ? db.ProfessoresTurmas.Any(p => p.TurmaId == a.TurmaId && p.ProfessorId == id) : ids.Contains(a.TurmaId)))).ToListAsync());
    }

    [HttpPost("aulas"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> CriarAula(AulaRequest r)
    {
        if (r.Fim <= r.Inicio || !await db.Turmas.AnyAsync(t => t.IdTurma == r.TurmaId))
            return BadRequest(new { mensagem = "Turma ou horário inválido." });
        var a = new Aula
        {
            TurmaId = r.TurmaId,
            Data = r.Data,
            Inicio = r.Inicio,
            Fim = r.Fim
        };
        db.Aulas.Add(a);
        await db.SaveChangesAsync();
        return Ok(a);
    }

    [HttpPost("aulas/{id:int}/cancelar"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> CancelarAula(int id)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Recurso(db, $"aula:{id}");
        var a = await db.Aulas.FindAsync(id);
        if (a == null)
            return NotFound();
        if (a.FrequenciaFechada || await db.Presencas.AnyAsync(p => p.AulaId == id))
            return Conflict(new { mensagem = "Aula com frequência registrada não pode ser cancelada." });
        a.Cancelada = true;
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return NoContent();
    }

    [HttpPost("aulas/{id:int}/fechar-frequencia"), Authorize(Roles = Perfis.Equipe)]
    public async Task<IActionResult> Fechar(int id)
    {
        await chegada.FecharFrequencia(User, id);
        return NoContent();
    }
}
