using System.Security.Claims;
using AtlasTech_api.Models;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Services;
public class IndicadoresService(GestaoAtrasoContext db, AcessoService acesso)
{
    public async Task<object> Consultar(ClaimsPrincipal u, DateOnly inicio, DateOnly fim)
    {
        if (inicio > fim || fim.DayNumber - inicio.DayNumber > 366)
            throw new RegraException(400, "Informe um período de até 366 dias.");
        var q = acesso.Presencas(u).Where(p => db.Aulas.Any(a => a.Id == p.AulaId && a.Data >= inicio && a.Data <= fim));
        var os = acesso.Ordens(u).Where(o => o.AbertaEm >= new DateTimeOffset(inicio.ToDateTime(TimeOnly.MinValue), TimeSpan.FromHours(-3)) && o.AbertaEm < new DateTimeOffset(fim.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.FromHours(-3)));
        var totais = await q.GroupBy(p => 1).Select(g => new { Presencas = g.Count(), Atrasos = g.Count(p => p.Tipo == "Atraso"), Faltas = g.Count(p => p.Tipo == "Falta"), PontosAtivos = g.Count(p => !p.Justificada && p.Tipo != "Pontual") }).SingleOrDefaultAsync();
        var ranking = await (
            from p in q
            where p.Tipo != "Pontual" && !p.Justificada
            join m in db.Matriculas on p.MatriculaId equals m.Id
            join a in db.Usuarios on m.AlunoId equals a.IdUsuario
            group p by new
            {
                a.IdUsuario,
                a.Nome
            }

                into g
                orderby g.Count()descending
                select new
                {
                    Id = g.Key.IdUsuario,
                    g.Key.Nome,
                    Total = g.Count()
                }

        ).Take(10).ToListAsync();
        return new
        {
            totais,
            ordensAbertas = await os.CountAsync(o => o.Status != "Concluída"),
            ordensConcluidas = await os.CountAsync(o => o.Status == "Concluída"),
            ranking
        };
    }
}
