using System.ComponentModel.DataAnnotations;
using AtlasTech_api.Domain;
using AtlasTech_api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
namespace AtlasTech_api.Controllers;
[ApiController,Route("api/professor"),Authorize(Roles=Perfis.Professor)]
public class ProfessorPainelController(PainelEscolarConsultas consultas):ControllerBase
{
 [HttpGet("inicio")] public async Task<IActionResult> Inicio()=>Ok(await consultas.Inicio(User));
 [HttpGet("turmas")] public async Task<IActionResult> Turmas([Range(1,100000)]int pagina=1,string? buscar=null,string? turno=null,string? periodo=null)=>Ok(await consultas.Turmas(User,pagina,buscar,turno,periodo));
 [HttpGet("alunos")] public async Task<IActionResult> Alunos([Range(1,100000)]int pagina=1,int? turmaId=null,string? buscar=null,string? status=null,string ordem="ocorrencias",int? alunoId=null,[Range(1,366)]int? dias=null)=>Ok(await consultas.Alunos(User,pagina,turmaId,buscar,status,ordem,alunoId,dias));
 [HttpGet("acolhimentos")] public async Task<IActionResult> Ordens([Range(1,100000)]int pagina=1,string? buscar=null,int? turmaId=null,string? status=null,DateOnly? inicio=null,DateOnly? fim=null,string? prioridade=null)=>Ok(await consultas.Ordens(User,pagina,buscar,turmaId,status,inicio,fim,prioridade));
 [HttpGet("relatorios")] public async Task<IActionResult> Relatorios(DateOnly inicio,DateOnly fim)=>Ok(await consultas.Relatorios(User,inicio,fim));
}