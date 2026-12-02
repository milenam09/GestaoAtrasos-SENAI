using AtlasTech_api.Dtos;
using System.ComponentModel.DataAnnotations;
using AtlasTech_api.Models;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Controllers;
[ApiController, Route("api/perfil")]
public class PerfilController(GestaoAtrasoContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Obter()
    {
        var id = AcessoService.Id(User);
        return Ok(await db.Usuarios.Where(u => u.IdUsuario == id).Select(u => new { u.IdUsuario, u.Nome, u.Email, u.DataNascimento }).SingleAsync());
    }

    [HttpPut]
    public async Task<IActionResult> Atualizar(PerfilRequest r)
    {
        var u = await db.Usuarios.FindAsync(AcessoService.Id(User));
        u!.Nome = r.Nome.Trim();
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("senha")]
    public async Task<IActionResult> Senha(SenhaRequest r)
    {
        var u = await db.Usuarios.FindAsync(AcessoService.Id(User));
        if (!SenhaService.VerificarSenha(r.SenhaAtual, u!.Senha))
            return BadRequest(new { mensagem = "Senha atual inválida." });
        u.Senha = SenhaService.GerarHash(r.NovaSenha);
        u.TokenVersion++;
        await db.SaveChangesAsync();
        return NoContent();
    }
}

public record PerfilRequest([Required, MaxLength(100)] string Nome);
public record SenhaRequest([Required] string SenhaAtual, [Required, MinLength(10), MaxLength(128)] string NovaSenha);
