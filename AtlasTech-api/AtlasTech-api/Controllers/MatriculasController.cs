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
public class MatriculasController(GestaoAtrasoContext db, AcessoService acesso) : ControllerBase
{
    [HttpGet("matriculas")]
    public async Task<IActionResult> Matriculas() => Ok(await (
        from m in acesso.Matriculas(User).AsNoTracking()join a in db.Usuarios on m.AlunoId equals a.IdUsuario
        join t in db.Turmas on m.TurmaId equals t.IdTurma
        select new { m.Id, m.AlunoId, m.TurmaId, Aluno = a.Nome, Turma = t.Sigla, m.Inicio, m.Fim, m.Versao }).Take(500).ToListAsync());
    [HttpPost("matriculas"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> Matricular(MatriculaRequest r)
    {
        if (!await db.Usuarios.AnyAsync(u => u.IdUsuario == r.AlunoId && u.TipoUsuarioNavigation!.NomeTipo == Perfis.Aluno) || !await db.Turmas.AnyAsync(t => t.IdTurma == r.TurmaId))
            return BadRequest(new { mensagem = "Aluno ou turma inválido." });
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Aluno(db, r.AlunoId);
        if (await db.Matriculas.AnyAsync(m => m.AlunoId == r.AlunoId && (m.Fim == null || m.Fim >= r.Inicio)))
            return Conflict(new { mensagem = "Encerre a matrícula vigente antes de transferir o aluno." });
        var m = new Matricula
        {
            AlunoId = r.AlunoId,
            TurmaId = r.TurmaId,
            Inicio = r.Inicio
        };
        db.Matriculas.Add(m);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Ok(m);
    }

    [HttpPut("matriculas/{id:int}/encerrar"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> EncerrarMatricula(int id, EncerrarMatriculaRequest r)
    {
        var m = await acesso.ExigirMatricula(User, id);
        await using var tx = await db.Database.BeginTransactionAsync();
        await TravaBanco.Aluno(db, m.AlunoId);
        await db.Entry(m).ReloadAsync();
        if (!m.Versao.SequenceEqual(r.Versao) || m.Fim.HasValue || r.Fim < m.Inicio)
            return Conflict(new { mensagem = "Matrícula alterada ou período inválido." });
        m.Fim = r.Fim;
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return NoContent();
    }
}
