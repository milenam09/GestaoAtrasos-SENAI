using AtlasTech_api.Dtos;
using AtlasTech_api.Domain;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AtlasTech_api.Controllers;
[ApiController, Route("api/relatorios"), Authorize(Roles = Perfis.Equipe)]
public class RelatoriosController(IndicadoresService indicadores) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Consultar(DateOnly inicio, DateOnly fim) => Ok(await indicadores.Consultar(User, inicio, fim));
}
