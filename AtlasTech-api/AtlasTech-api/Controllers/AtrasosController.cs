using AtlasTech_api.Dtos;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Controllers;
[ApiController, Route("api/aluno/{alunoId:int}/atrasos"), Authorize(Roles = Perfis.Aluno)]
public class AtrasosController(AcessoService acesso, RecorrenciaService recorrencia) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Listar(int alunoId, int limit = 50)
    {
        if (alunoId != AcessoService.Id(User))
            return Forbid();
        if (limit < 1 || limit > 100)
            return BadRequest();
        return Ok(await acesso.Presencas(User).AsNoTracking().Where(p => p.Tipo == "Atraso").OrderByDescending(p => p.Id).Take(limit).Select(p => new { p.Id, p.HorarioPrevisto, p.ChegadaEm, p.Liberacao, p.Justificada }).ToListAsync());
    }

    [HttpGet("metricas")]
    public async Task<IActionResult> Metricas(int alunoId)
    {
        if (alunoId != AcessoService.Id(User))
            return Forbid();
        return Ok(new { pontosAtivos = await recorrencia.Pontos(alunoId).CountAsync(), limite = 3 });
    }
}
