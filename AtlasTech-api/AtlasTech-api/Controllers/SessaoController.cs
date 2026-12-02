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
public class SessaoController(GestaoAtrasoContext db) : ControllerBase
{
    [HttpGet("sessao")]
    public async Task<IActionResult> Sessao()
    {
        var id = AcessoService.Id(User);
        return Ok(await db.Usuarios.Where(u => u.IdUsuario == id).Select(u => new { u.IdUsuario, u.Nome, u.Email, Perfil = u.TipoUsuarioNavigation!.NomeTipo }).SingleAsync());
    }
}
