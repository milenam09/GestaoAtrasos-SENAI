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
public class TurmasController(GestaoAtrasoContext db) : ControllerBase
{
    [HttpGet("pessoas"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> Pessoas() => Ok(await db.Usuarios.AsNoTracking().OrderBy(u => u.Nome).Select(u => new { u.IdUsuario, u.Nome, Perfil = u.TipoUsuarioNavigation!.NomeTipo }).Take(500).ToListAsync());
    [HttpGet("modelos-ensino"), Authorize(Roles = Perfis.Equipe)]
    public async Task<IActionResult> Modelos() => Ok(await db.ModelosEnsino.AsNoTracking().ToListAsync());
    [HttpGet("turmas"), Authorize(Roles = Perfis.Equipe)]
    public async Task<IActionResult> Turmas()
    {
        var id = AcessoService.Id(User);
        return Ok(await db.Turmas.Where(t => AcessoService.Gestao(User) || db.ProfessoresTurmas.Any(p => p.TurmaId == t.IdTurma && p.ProfessorId == id)).Select(t => new { t.IdTurma, t.Curso, t.Sigla, t.Periodo, t.Turno, t.HorarioEntrada, t.ModeloEnsinoId }).Take(200).ToListAsync());
    }

    [HttpPost("turmas"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> CriarTurma(TurmaRequest r)
    {
        if (!await db.ModelosEnsino.AnyAsync(m => m.Id == r.ModeloEnsinoId))
            return BadRequest(new { mensagem = "Modelo de ensino inválido." });
        var t = new Turma
        {
            Curso = r.Curso,
            Sigla = r.Sigla,
            Periodo = r.Periodo,
            Turno = r.Turno,
            HorarioEntrada = r.HorarioEntrada,
            ModeloEnsinoId = r.ModeloEnsinoId,
            LimiteAtrasosConsecutivos = 3
        };
        db.Turmas.Add(t);
        await db.SaveChangesAsync();
        return Ok(new { id = t.IdTurma });
    }

    [HttpPut("turmas/{id:int}/modelo-ensino"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> Classificar(int id, ModeloTurmaRequest r)
    {
        var turma = await db.Turmas.FindAsync(id);
        if (turma == null)
            return NotFound();
        if (!await db.ModelosEnsino.AnyAsync(m => m.Id == r.ModeloEnsinoId))
            return BadRequest(new { mensagem = "Modelo de ensino inválido." });
        turma.ModeloEnsinoId = r.ModeloEnsinoId;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("turmas/{id:int}/professores"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> VincularProfessor(int id, ProfessorRequest r)
    {
        if (!await db.Turmas.AnyAsync(t => t.IdTurma == id) || !await db.Usuarios.AnyAsync(u => u.IdUsuario == r.ProfessorId && u.TipoUsuarioNavigation!.NomeTipo == Perfis.Professor))
            return BadRequest(new { mensagem = "Turma ou professor inválido." });
        if (!await db.ProfessoresTurmas.AnyAsync(x => x.TurmaId == id && x.ProfessorId == r.ProfessorId))
        {
            db.ProfessoresTurmas.Add(new ProfessorTurma { TurmaId = id, ProfessorId = r.ProfessorId });
            await db.SaveChangesAsync();
        }

        return NoContent();
    }
}
