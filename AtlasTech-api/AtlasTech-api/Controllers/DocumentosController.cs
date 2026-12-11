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
public class DocumentosController(GestaoAtrasoContext db, AcessoService acesso, DocumentoService documentos) : ControllerBase
{
    [HttpGet("documentos")]
    public async Task<IActionResult> Documentos([FromQuery, Range(1, 100000)] int pagina = 1)
    {
        var ids = acesso.Presencas(User).Select(p => p.Id);
        var id = AcessoService.Id(User);
        var sigilo = AcessoService.Sigilo(User);
        var consulta = db.Documentos.AsNoTracking().Where(d => ids.Contains(d.PresencaId) && (sigilo || (!d.Sigiloso && d.EnviadoPorId == id)));
        var total = await consulta.CountAsync();
        var items = await consulta.OrderByDescending(d => d.EnviadoEm).ThenBy(d => d.Id).Skip((pagina - 1) * 50).Take(50).ToListAsync();
        return Ok(new { items, total, pagina, tamanhoPagina = 50 });
    }

    [HttpPost("documentos"), RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> Enviar([FromForm] int presencaId, [FromForm] IFormFile arquivo, [FromForm] int? historicoId) => Ok(await documentos.Enviar(User, presencaId, arquivo, historicoId));
    [HttpGet("documentos/{id:guid}")]
    public async Task<IActionResult> Baixar(Guid id)
    {
        var(d, bytes) = await documentos.Baixar(User, id);
        return File(bytes, d.ContentType, d.NomeOriginal);
    }

    [HttpPut("documentos/{id:guid}/analise"), Authorize(Roles = "AQV,Coordenação")]
    public async Task<IActionResult> Analisar(Guid id, AnaliseRequest r)
    {
        await documentos.Analisar(User, id, r.Aprovar, r.Versao);
        return NoContent();
    }
}
