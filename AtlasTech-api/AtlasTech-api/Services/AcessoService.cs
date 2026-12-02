using System.Security.Claims;
using AtlasTech_api.Domain;
using AtlasTech_api.Models;
using Microsoft.EntityFrameworkCore;

namespace AtlasTech_api.Services;
public sealed class RegraException(int status, string mensagem) : Exception(mensagem)
{
    public int Status { get; } = status;
}

public class AcessoService(GestaoAtrasoContext db)
{
    public static int Id(ClaimsPrincipal u) => int.TryParse(u.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : throw new RegraException(401, "Sessão inválida.");
    public static bool Gestao(ClaimsPrincipal u) => u.IsInRole(Perfis.Admin) || u.IsInRole(Perfis.Aqv) || u.IsInRole(Perfis.Coordenacao);
    public static bool Sigilo(ClaimsPrincipal u) => u.IsInRole(Perfis.Aqv) || u.IsInRole(Perfis.Coordenacao);
    public IQueryable<Matricula> Matriculas(ClaimsPrincipal u)
    {
        var q = db.Matriculas.AsQueryable();
        var id = Id(u);
        if (Gestao(u))
            return q;
        if (u.IsInRole(Perfis.Professor))
            return q.Where(m => db.ProfessoresTurmas.Any(p => p.TurmaId == m.TurmaId && p.ProfessorId == id));
        if (u.IsInRole(Perfis.Aluno))
            return q.Where(m => m.AlunoId == id);
        return q.Where(m => false);
    }

    public async Task<Matricula> ExigirMatricula(ClaimsPrincipal u, int id) => await Matriculas(u).SingleOrDefaultAsync(m => m.Id == id) ?? throw new RegraException(404, "Matrícula não encontrada.");
    public async Task ExigirTurma(ClaimsPrincipal u, int turmaId)
    {
        if (!Gestao(u) && !(u.IsInRole(Perfis.Professor) && await db.ProfessoresTurmas.AnyAsync(x => x.TurmaId == turmaId && x.ProfessorId == Id(u))))
            throw new RegraException(403, "Turma não autorizada.");
    }

    public IQueryable<Presenca> Presencas(ClaimsPrincipal u)
    {
        var ids = Matriculas(u).Select(m => m.Id);
        return db.Presencas.Where(p => ids.Contains(p.MatriculaId));
    }

    public IQueryable<OrdemServico> Ordens(ClaimsPrincipal u)
    {
        var ids = Matriculas(u).Select(m => m.Id);
        return db.OrdensServico.Where(o => ids.Contains(o.MatriculaId));
    }

    public async Task<OrdemServico> ExigirOrdem(ClaimsPrincipal u, int id) => await Ordens(u).SingleOrDefaultAsync(o => o.Id == id) ?? throw new RegraException(404, "OS não encontrada.");
}

public static class TravaBanco
{
    public static async Task Aluno(GestaoAtrasoContext db, int alunoId) => await Recurso(db, $"aluno:{alunoId}");
    public static async Task Recurso(GestaoAtrasoContext db, string recurso)
    {
        await db.Database.ExecuteSqlInterpolatedAsync($@"DECLARE @result int; EXEC @result = sys.sp_getapplock @Resource={recurso}, @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=5000; IF @result < 0 THROW 51000, 'Operacao concorrente. Tente novamente.', 1;");
    }
}
