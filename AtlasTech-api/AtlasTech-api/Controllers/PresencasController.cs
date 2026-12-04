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
public class PresencasController(GestaoAtrasoContext db, AcessoService acesso, ChegadaService chegada, RecorrenciaService recorrencia, TimeProvider tempo) : ControllerBase
{
    [HttpPost("qrcode"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> Qr(QrRequest r) => Ok(await chegada.Emitir(User, r.AulaId, r.Totem));
    [HttpPost("qrcode/geral"), Authorize(Roles = Perfis.Gestao)]
    public async Task<IActionResult> QrGeral() => Ok(await chegada.EmitirGeral(User));
    [HttpPost("chegadas"), Authorize(Roles = Perfis.Aluno)]
    public async Task<IActionResult> Chegar(ChegadaRequest r) => Ok(await chegada.Registrar(User, r.Token, r.Motivo));
    [HttpGet("presencas")]
    public async Task<IActionResult> Presencas([FromQuery, Range(1, 100000)] int pagina = 1, string? tipo = null)
    {
        var q = acesso.Presencas(User).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(tipo))
        {
            if (tipo is not ("Pontual" or "Atraso" or "Falta"))
                return BadRequest(new { mensagem = "Tipo de presença inválido." });
            q = q.Where(p => p.Tipo == tipo);
        }
        var total = await q.CountAsync();
        var items = await (
            from p in q
            join m in db.Matriculas on p.MatriculaId equals m.Id
            join a in db.Aulas on p.AulaId equals a.Id
            join u in db.Usuarios on m.AlunoId equals u.IdUsuario
            orderby a.Data descending, p.Id descending
            select new
            {
                p.Id,
                p.MatriculaId,
                Aluno = u.Nome,
                a.Data,
                p.Tipo,
                p.HorarioPrevisto,
                p.ChegadaEm,
                p.MinutosAtraso,
                p.Liberacao,
                p.Justificada,
                p.OrdemServicoId,
                p.Versao
            }

        ).Skip((pagina - 1) * 50).Take(50).ToListAsync();
        return Ok(new { items, total, pagina });
    }

    [HttpGet("pontos/{alunoId:int}")]
    public async Task<IActionResult> Pontos(int alunoId)
    {
        var proprios = User.IsInRole(Perfis.Aluno) && alunoId == AcessoService.Id(User);
        if (!proprios && !await acesso.Matriculas(User).AnyAsync(m => m.AlunoId == alunoId))
            return NotFound();
        var permitidas = acesso.Presencas(User).Select(p => p.Id);
        return Ok(new { ativos = await recorrencia.Pontos(alunoId).Where(p => permitidas.Contains(p.Id)).CountAsync(), limite = 3 });
    }

    [HttpPut("presencas/{id:int}/motivo"), Authorize(Roles=Perfis.Aluno)]
    public async Task<IActionResult> Motivo(int id, MotivoRequest r)
    {
        var p=await acesso.Presencas(User).SingleOrDefaultAsync(p=>p.Id==id);
        if(p==null)return NotFound();
        p.Motivo=r.Motivo;await db.SaveChangesAsync();return NoContent();
    }
    [HttpPut("presencas/{id:int}/liberacao"), Authorize(Roles = Perfis.Equipe)]
    public async Task<IActionResult> Liberar(int id, LiberacaoRequest r)
    {
        if (r.Status is not ("Liberado" or "Retido"))
            return BadRequest();
        var p = await acesso.Presencas(User).SingleOrDefaultAsync(p => p.Id == id);
        if (p == null)
            return NotFound();
        if (!p.Versao.SequenceEqual(r.Versao))
            return Conflict(new { mensagem = "Registro alterado. Atualize a tela." });
        p.Liberacao = r.Status;
        p.LiberadoPorId = AcessoService.Id(User);
        p.LiberadoEm = tempo.GetUtcNow();
        await db.SaveChangesAsync();
        return NoContent();
    }
}
